-- ============================================================================
-- Migration 052: Sprint P0 Concurrency & Database Integrity Hardening
-- ============================================================================
-- Additive, idempotent migration (does NOT modify migrations 001–051, does NOT
-- drop `entitlements_active_reseller_addon_uniq` from migration 041, does NOT
-- change any pricing, point costs, or enforcement flags).
--
-- Addresses three cross-instance race conditions identified in
-- `docs/audit/sprint-p0-final-verification.md`:
--   1. Renewal concurrency: `apply_personal_renewal_atomic` locks `invitations`
--      row (`FOR UPDATE`), prevents lost updates across concurrent renewal orders,
--      prevents double-counting on webhook retries, and enforces monotonic expiry.
--   2. Personal add-on checkout concurrency: `create_personal_order_atomic`
--      serializes per-invitation checkout via `pg_advisory_xact_lock` so parallel
--      requests across instances cannot create overlapping pending photo add-ons.
--   3. Cross-package photo add-on concurrency (Personal & Reseller):
--      - Partial unique indexes `entitlements_active_photobooth_uniq` and
--        `entitlements_active_photowall_uniq` prevent any invitation from holding
--        two active photo ADD-ON entitlements granting `photoBooth` or `photoWall`,
--        even across different `package_code`s (e.g. `reseller-addon-photobooth` vs
--        `reseller-addon-photobooth_bundle`, or Personal vs Reseller add-ons).
--        Historical plan/legacy rows (`basic`, `standard`, `premium`,
--        `reseller-legacy-photo`) are intentionally excluded from the unique
--        indexes so legacy grandfathering and plan upgrades are never broken,
--        while the advisory-locked RPCs still check ALL active entitlements
--        (including plan/legacy rows) before allowing new add-on purchases.
--      - `reseller_purchase_addon_atomic` executes advisory lock + conflict check
--        + reserve + entitlement insert + consume in ONE transaction.
--
-- ============================================================================
-- PRE-FLIGHT READ-ONLY CONFLICT QUERIES (run BEFORE applying this migration!)
-- ============================================================================
-- -- A) Active duplicate PhotoBooth ADD-ON entitlements per invitation (must return 0 rows):
-- select invitation_id, count(*) as active_count, array_agg(package_code order by created_at) as codes,
--        array_agg(id order by created_at) as entitlement_ids
-- from public.entitlements
-- where is_active = true
--   and invitation_id is not null
--   and package_code in (
--     'addon-photobooth',
--     'addon-photowall',
--     'addon-photobooth-bundle',
--     'reseller-addon-photobooth',
--     'reseller-addon-photowall',
--     'reseller-addon-photobooth_bundle'
--   )
--   and coalesce((features->>'photoBooth')::boolean, false) = true
-- group by invitation_id
-- having count(*) > 1;
--
-- -- B) Active duplicate PhotoWall ADD-ON entitlements per invitation (must return 0 rows):
-- select invitation_id, count(*) as active_count, array_agg(package_code order by created_at) as codes,
--        array_agg(id order by created_at) as entitlement_ids
-- from public.entitlements
-- where is_active = true
--   and invitation_id is not null
--   and package_code in (
--     'addon-photobooth',
--     'addon-photowall',
--     'addon-photobooth-bundle',
--     'reseller-addon-photobooth',
--     'reseller-addon-photowall',
--     'reseller-addon-photobooth_bundle'
--   )
--   and coalesce((features->>'photoWall')::boolean, false) = true
-- group by invitation_id
-- having count(*) > 1;
--
-- -- C) Check stale renewal syncs between invitation_publication_periods and invitations:
-- select p.invitation_id, p.source_order_id, p.ends_at as period_ends_at, i.expires_at as inv_expires_at, i.status
-- from public.invitation_publication_periods p
-- join public.invitations i on i.id = p.invitation_id
-- where p.period_type = 'renewal'
--   and (i.status = 'archived' or i.expires_at is null or i.expires_at < p.ends_at)
-- order by p.created_at desc;
--
-- -- D) Check fresh overlapping pending Personal photo add-on orders:
-- select invitation_id, count(*) as pending_count, array_agg(order_code order by created_at) as order_codes,
--        array_agg(package_code order by created_at) as package_codes
-- from public.orders
-- where status = 'pending'
--   and invitation_id is not null
--   and created_at > now() - interval '20 hours'
--   and (
--     package_code in ('addon-photobooth', 'addon-photowall', 'addon-photobooth-bundle')
--     or coalesce(metadata->'bundledAddons', '[]'::jsonb) <> '[]'::jsonb
--   )
-- group by invitation_id
-- having count(*) > 1;
-- ============================================================================

-- 1) Pre-flight safety guard: abort cleanly (without altering existing data)
--    if active duplicate PhotoBooth/PhotoWall ADD-ON rows already exist.
--    Legacy/plan rows (`basic`, `standard`, `premium`, `reseller-legacy-photo`)
--    are excluded because migration 036 legitimately backfilled them with photo flags.
do $$
declare
  v_dup_booth integer;
  v_dup_wall  integer;
begin
  select count(*) into v_dup_booth
  from (
    select invitation_id
    from public.entitlements
    where is_active = true
      and invitation_id is not null
      and package_code in (
        'addon-photobooth',
        'addon-photowall',
        'addon-photobooth-bundle',
        'reseller-addon-photobooth',
        'reseller-addon-photowall',
        'reseller-addon-photobooth_bundle'
      )
      and coalesce((features->>'photoBooth')::boolean, false) = true
    group by invitation_id
    having count(*) > 1
  ) t;

  select count(*) into v_dup_wall
  from (
    select invitation_id
    from public.entitlements
    where is_active = true
      and invitation_id is not null
      and package_code in (
        'addon-photobooth',
        'addon-photowall',
        'addon-photobooth-bundle',
        'reseller-addon-photobooth',
        'reseller-addon-photowall',
        'reseller-addon-photobooth_bundle'
      )
      and coalesce((features->>'photoWall')::boolean, false) = true
    group by invitation_id
    having count(*) > 1
  ) t;

  if v_dup_booth > 0 or v_dup_wall > 0 then
    raise exception
      'MIGRATION_052_CONFLICT: Ditemukan duplikasi entitlement add-on foto aktif (photoBooth=% undangan, photoWall=% undangan). Jalankan query pre-flight A dan B dan rekonsiliasi secara manual sebelum menerapkan migrasi 052.',
      v_dup_booth,
      v_dup_wall;
  end if;
end;
$$;

-- 2) Additive cross-package unique partial indexes for photo ADD-ON entitlements
--    (preserves `entitlements_active_reseller_addon_uniq` from migration 041 and
--    leaves historical `basic`/`standard`/`premium`/`reseller-legacy-photo` rows untouched).
create unique index if not exists entitlements_active_photobooth_uniq
  on public.entitlements (invitation_id)
  where is_active = true
    and invitation_id is not null
    and package_code in (
      'addon-photobooth',
      'addon-photowall',
      'addon-photobooth-bundle',
      'reseller-addon-photobooth',
      'reseller-addon-photowall',
      'reseller-addon-photobooth_bundle'
    )
    and coalesce((features->>'photoBooth')::boolean, false) = true;

create unique index if not exists entitlements_active_photowall_uniq
  on public.entitlements (invitation_id)
  where is_active = true
    and invitation_id is not null
    and package_code in (
      'addon-photobooth',
      'addon-photowall',
      'addon-photobooth-bundle',
      'reseller-addon-photobooth',
      'reseller-addon-photowall',
      'reseller-addon-photobooth_bundle'
    )
    and coalesce((features->>'photoWall')::boolean, false) = true;

-- 3) Atomic Personal renewal RPC (`FOR UPDATE` row lock + idempotent monotonic sync)
create or replace function public.apply_personal_renewal_atomic(
  p_invitation_id   uuid,
  p_workspace_id    uuid,
  p_order_id        uuid,
  p_actor_user_id   uuid default null,
  p_duration_months integer default 12,
  p_grace_days      integer default 30
)
returns table (
  applied       boolean,
  duplicate     boolean,
  recovered     boolean,
  starts_at     timestamptz,
  ends_at       timestamptz,
  grace_ends_at timestamptz,
  renewal_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv          public.invitations%rowtype;
  v_period       public.invitation_publication_periods%rowtype;
  v_starts_at    timestamptz;
  v_ends_at      timestamptz;
  v_grace_at     timestamptz;
  v_next_status  text;
  v_next_count   integer;
  v_period_count integer;
  v_needs_sync   boolean := false;
begin
  if p_duration_months is null or p_duration_months <= 0 or p_duration_months > 120 then
    raise exception 'INVALID_RENEWAL_DURATION';
  end if;
  if p_grace_days is null or p_grace_days < 0 or p_grace_days > 365 then
    raise exception 'INVALID_RENEWAL_GRACE_DAYS';
  end if;

  -- Serialize all concurrent renewals for the same invitation inside PostgreSQL.
  select * into v_inv
  from public.invitations as i
  where i.id = p_invitation_id
    and i.workspace_id = p_workspace_id
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND';
  end if;

  -- Check if this exact order already produced a renewal period row.
  select * into v_period
  from public.invitation_publication_periods as p
  where p.source_order_id = p_order_id;

  if found then
    if v_period.invitation_id <> p_invitation_id then
      raise exception 'RENEWAL_ORDER_INVITATION_MISMATCH';
    end if;

    -- Determine whether the invitation still needs monotonic sync to match the recorded period.
    if v_inv.status = 'archived'
      or v_inv.expires_at is null
      or v_inv.expires_at < v_period.ends_at
      or (
        v_inv.expires_at = v_period.ends_at
        and (v_inv.grace_ends_at is null or v_inv.grace_ends_at < v_period.grace_ends_at)
      ) then
      v_needs_sync := true;
    end if;

    if not v_needs_sync then
      return query select
        false,
        true,
        false,
        v_period.starts_at,
        coalesce(v_inv.expires_at, v_period.ends_at),
        coalesce(v_inv.grace_ends_at, v_period.grace_ends_at),
        v_inv.renewal_count;
      return;
    end if;

    select count(*)::integer into v_period_count
    from public.invitation_publication_periods as p
    where p.invitation_id = p_invitation_id
      and p.period_type = 'renewal';

    v_next_status := case when v_inv.status = 'archived' then 'published' else v_inv.status end;
    v_next_count := greatest(v_inv.renewal_count, coalesce(v_period_count, 1), 1);

    update public.invitations as i
    set status = v_next_status,
        expires_at = greatest(coalesce(i.expires_at, v_period.ends_at), v_period.ends_at),
        grace_ends_at = case
          when i.expires_at is null or i.expires_at < v_period.ends_at then v_period.grace_ends_at
          when i.expires_at = v_period.ends_at then greatest(coalesce(i.grace_ends_at, v_period.grace_ends_at), v_period.grace_ends_at)
          else i.grace_ends_at
        end,
        archived_at = null,
        renewal_count = v_next_count,
        updated_at = now()
    where i.id = p_invitation_id
      and i.workspace_id = p_workspace_id
    returning * into v_inv;

    return query select
      true,
      true,
      true,
      v_period.starts_at,
      v_inv.expires_at,
      v_inv.grace_ends_at,
      v_inv.renewal_count;
    return;
  end if;

  -- Fresh renewal: stack strictly from greatest(now(), current expires_at).
  v_starts_at := greatest(now(), coalesce(v_inv.expires_at, now()));
  v_ends_at := ((v_starts_at at time zone 'UTC') + make_interval(months => p_duration_months)) at time zone 'UTC';
  v_grace_at := v_ends_at + make_interval(days => p_grace_days);

  insert into public.invitation_publication_periods (
    invitation_id,
    workspace_id,
    period_type,
    source_order_id,
    starts_at,
    ends_at,
    grace_ends_at,
    created_by
  ) values (
    p_invitation_id,
    p_workspace_id,
    'renewal',
    p_order_id,
    v_starts_at,
    v_ends_at,
    v_grace_at,
    p_actor_user_id
  );

  v_next_status := case when v_inv.status = 'archived' then 'published' else v_inv.status end;
  v_next_count := v_inv.renewal_count + 1;

  update public.invitations as i
  set status = v_next_status,
      expires_at = greatest(coalesce(i.expires_at, v_ends_at), v_ends_at),
      grace_ends_at = case
        when i.expires_at is null or i.expires_at <= v_ends_at then v_grace_at
        else i.grace_ends_at
      end,
      archived_at = null,
      renewal_count = v_next_count,
      updated_at = now()
  where i.id = p_invitation_id
    and i.workspace_id = p_workspace_id
  returning * into v_inv;

  return query select
    true,
    false,
    false,
    v_starts_at,
    v_inv.expires_at,
    v_inv.grace_ends_at,
    v_inv.renewal_count;
end;
$$;

revoke all on function public.apply_personal_renewal_atomic(uuid, uuid, uuid, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.apply_personal_renewal_atomic(uuid, uuid, uuid, uuid, integer, integer) to service_role;

-- 4) Atomic Personal order creation RPC (advisory lock per invitation prevents
--    concurrent duplicate or overlapping pending photo add-on checkouts).
create or replace function public.create_personal_order_atomic(
  p_order_code      text,
  p_workspace_id    uuid,
  p_invitation_id   uuid,
  p_package_id      uuid,
  p_package_code    text,
  p_package_kind    text,
  p_package_name    text,
  p_amount_idr      integer,
  p_payment_note    text default null,
  p_metadata        jsonb default '{}'::jsonb,
  p_created_by      uuid default null,
  p_addon_codes     text[] default '{}'::text[],
  p_reuse_window_hr integer default 20
)
returns table (
  order_row jsonb,
  reused    boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv          public.invitations%rowtype;
  v_existing     public.orders%rowtype;
  v_created      public.orders%rowtype;
  v_req_sig      text;
  v_ord_sig      text;
  v_req_booth    boolean := false;
  v_req_wall     boolean := false;
  v_ord_booth    boolean := false;
  v_ord_wall     boolean := false;
  v_has_booth    boolean := false;
  v_has_wall     boolean := false;
  v_has_publish  boolean := false;
  v_has_premium  boolean := false;
  v_bundle_item  jsonb;
  v_bundle_code  text;
  v_bundle_codes text[];
  v_has_paid_basic   boolean := false;
  v_has_paid_premium boolean := false;
begin
  -- Serialize all concurrent order creations for this invitation across server instances.
  perform pg_advisory_xact_lock(hashtextextended('kn_personal_order:' || p_invitation_id::text, 0));

  select * into v_inv
  from public.invitations as i
  where i.id = p_invitation_id
    and i.workspace_id = p_workspace_id;

  if not found then
    raise exception 'INVITATION_WORKSPACE_MISMATCH';
  end if;
  if v_inv.status = 'archived' then
    raise exception 'INVITATION_ARCHIVED';
  end if;
  if v_inv.status = 'suspended' then
    raise exception 'INVITATION_SUSPENDED';
  end if;

  -- Canonical sorted add-on signature matching `normalizeAddonSignature` in TypeScript.
  select coalesce(string_agg(distinct btrim(code), ',' order by btrim(code)), '')
  into v_req_sig
  from unnest(coalesce(p_addon_codes, '{}'::text[])) as code
  where btrim(code) <> '';

  -- Compute effective photo add-on flags requested by this checkout.
  v_req_booth := (p_package_code in ('addon-photobooth', 'addon-photobooth-bundle'))
    or (coalesce(p_addon_codes, '{}'::text[]) && array['addon-photobooth', 'addon-photobooth-bundle']);
  v_req_wall := (p_package_code in ('addon-photowall', 'addon-photobooth-bundle'))
    or (coalesce(p_addon_codes, '{}'::text[]) && array['addon-photowall', 'addon-photobooth-bundle']);

  -- 1) Reuse exact matching fresh pending order (within 20 hours).
  for v_existing in
    select *
    from public.orders as o
    where o.workspace_id = p_workspace_id
      and o.invitation_id = p_invitation_id
      and o.status = 'pending'
      and o.package_code = p_package_code
      and o.created_at > now() - make_interval(hours => p_reuse_window_hr)
    order by o.created_at desc
  loop
    select coalesce(string_agg(distinct btrim(item->>'packageCode'), ',' order by btrim(item->>'packageCode')), '')
    into v_ord_sig
    from jsonb_array_elements(
      case when jsonb_typeof(v_existing.metadata->'bundledAddons') = 'array'
           then v_existing.metadata->'bundledAddons'
           else '[]'::jsonb
      end
    ) as item
    where btrim(coalesce(item->>'packageCode', '')) <> '';

    if v_ord_sig = v_req_sig then
      return query select to_jsonb(v_existing), true;
      return;
    end if;
  end loop;

  -- 2) Aggregate active non-expired entitlements for this invitation.
  select
    coalesce(bool_or(coalesce((e.features->>'photoBooth')::boolean, false)), false),
    coalesce(bool_or(coalesce((e.features->>'photoWall')::boolean, false)), false),
    coalesce(bool_or(coalesce((e.features->>'canPublish')::boolean, false)), false),
    coalesce(bool_or(coalesce((e.features->>'removeBranding')::boolean, false)), false)
  into v_has_booth, v_has_wall, v_has_publish, v_has_premium
  from public.entitlements as e
  where e.workspace_id = p_workspace_id
    and e.invitation_id = p_invitation_id
    and e.is_active = true
    and (e.expires_at is null or e.expires_at > now());

  if v_inv.is_legacy_root then
    v_has_booth := true;
    v_has_wall := true;
    v_has_publish := true;
  end if;

  select
    coalesce(bool_or(o.package_code in ('basic', 'standard')), false),
    coalesce(bool_or(o.package_code = 'premium'), false)
  into v_has_paid_basic, v_has_paid_premium
  from public.orders as o
  where o.workspace_id = p_workspace_id
    and o.invitation_id = p_invitation_id
    and o.status = 'paid';

  if p_package_kind = 'plan' then
    if v_has_premium or v_has_paid_premium then
      raise exception 'ALREADY_HAS_PREMIUM';
    end if;
    if p_package_code = 'basic' and (v_has_publish or v_has_paid_basic) then
      raise exception 'ALREADY_HAS_BASIC';
    end if;
  end if;

  if p_package_code = 'renewal-12m' and v_inv.status <> 'published' and not (v_has_publish or v_has_paid_basic or v_has_paid_premium) then
    raise exception 'RENEWAL_NOT_ELIGIBLE';
  end if;

  -- Check active entitlement conflicts (prevents duplicate & partial-bundle overcharge).
  if v_req_booth and v_req_wall then
    if v_has_booth and v_has_wall then
      raise exception 'ALREADY_HAS_BOTH_PHOTO_ADDONS';
    elsif v_has_booth then
      raise exception 'PARTIAL_BUNDLE_PHOTOBOOTH';
    elsif v_has_wall then
      raise exception 'PARTIAL_BUNDLE_PHOTOWALL';
    end if;
  elsif v_req_booth and v_has_booth then
    raise exception 'ALREADY_HAS_PHOTOBOOTH';
  elsif v_req_wall and v_has_wall then
    raise exception 'ALREADY_HAS_PHOTOWALL';
  end if;

  -- 3) Block different fresh pending order with overlapping photo add-ons.
  if v_req_booth or v_req_wall then
    for v_existing in
      select *
      from public.orders as o
      where o.workspace_id = p_workspace_id
        and o.invitation_id = p_invitation_id
        and o.status = 'pending'
        and o.created_at > now() - make_interval(hours => p_reuse_window_hr)
      order by o.created_at desc
    loop
      v_bundle_codes := '{}'::text[];
      for v_bundle_item in
        select item
        from jsonb_array_elements(
          case when jsonb_typeof(v_existing.metadata->'bundledAddons') = 'array'
               then v_existing.metadata->'bundledAddons'
               else '[]'::jsonb
          end
        ) as item
      loop
        v_bundle_code := btrim(coalesce(v_bundle_item->>'packageCode', ''));
        if v_bundle_code <> '' then
          v_bundle_codes := array_append(v_bundle_codes, v_bundle_code);
        end if;
      end loop;

      v_ord_booth := (v_existing.package_code in ('addon-photobooth', 'addon-photobooth-bundle'))
        or (v_bundle_codes && array['addon-photobooth', 'addon-photobooth-bundle']);
      v_ord_wall := (v_existing.package_code in ('addon-photowall', 'addon-photobooth-bundle'))
        or (v_bundle_codes && array['addon-photowall', 'addon-photobooth-bundle']);

      if (v_req_booth and v_ord_booth) or (v_req_wall and v_ord_wall) then
        raise exception 'PENDING_OVERLAPPING_PHOTO_ADDON:%', v_existing.order_code;
      end if;
    end loop;
  end if;

  -- 4) Insert the new pending order atomically.
  insert into public.orders (
    order_code,
    workspace_id,
    invitation_id,
    package_id,
    package_code,
    package_name,
    amount_idr,
    discount_idr,
    final_amount_idr,
    status,
    payment_provider,
    payment_note,
    metadata,
    created_by
  ) values (
    p_order_code,
    p_workspace_id,
    p_invitation_id,
    p_package_id,
    p_package_code,
    p_package_name,
    p_amount_idr,
    0,
    p_amount_idr,
    'pending',
    'manual',
    p_payment_note,
    coalesce(p_metadata, '{}'::jsonb),
    p_created_by
  )
  returning * into v_created;

  return query select to_jsonb(v_created), false;
end;
$$;

revoke all on function public.create_personal_order_atomic(text, uuid, uuid, uuid, text, text, text, integer, text, jsonb, uuid, text[], integer) from public, anon, authenticated;
grant execute on function public.create_personal_order_atomic(text, uuid, uuid, uuid, text, text, text, integer, text, jsonb, uuid, text[], integer) to service_role;

-- 5) Atomic Reseller add-on purchase RPC (advisory lock per invitation +
--    reserve + entitlement insert + consume in ONE PostgreSQL transaction).
create or replace function public.reseller_purchase_addon_atomic(
  p_workspace_id   uuid,
  p_invitation_id  uuid,
  p_addon_code     text,
  p_actor_user_id  uuid,
  p_reserve_key    text,
  p_consume_key    text
)
returns table (
  addon_code       text,
  point_cost       integer,
  features         jsonb,
  balance_points   integer,
  reserved_points  integer,
  available_points integer,
  duplicate        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv         public.invitations%rowtype;
  v_cfg         public.reseller_addon_configs%rowtype;
  v_existing    public.reseller_point_ledger%rowtype;
  v_acc         public.reseller_point_accounts%rowtype;
  v_has_booth   boolean := false;
  v_has_wall    boolean := false;
  v_pkg_code    text;
  v_consume_row record;
begin
  if p_addon_code not in ('photobooth', 'photowall', 'photobooth_bundle') then
    raise exception 'INVALID_RESELLER_ADDON_CODE';
  end if;

  -- Serialize all concurrent add-on purchases (even cross-package) for the same invitation.
  perform pg_advisory_xact_lock(hashtextextended('kn_reseller_addon:' || p_invitation_id::text, 0));

  select * into v_inv
  from public.invitations as i
  where i.id = p_invitation_id
    and i.workspace_id = p_workspace_id
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND';
  end if;
  if v_inv.is_legacy_root then
    raise exception 'LEGACY_ROOT_PROTECTED';
  end if;
  if v_inv.status in ('archived', 'suspended') then
    raise exception 'INVITATION_UNAVAILABLE';
  end if;

  -- Idempotency fast-path under lock: return existing receipt without double-charging.
  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_consume_key
    and l.workspace_id = p_workspace_id;

  if found then
    select * into v_acc
    from public.reseller_point_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      p_addon_code,
      coalesce((v_existing.metadata->>'pointCost')::integer, v_existing.points),
      coalesce(v_existing.metadata->'features', '{}'::jsonb),
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      greatest(0, coalesce(v_acc.balance_points, v_existing.balance_after_points) - coalesce(v_acc.reserved_points, v_existing.reserved_after_points)),
      true;
    return;
  end if;

  select * into v_cfg
  from public.reseller_addon_configs as c
  where c.code = p_addon_code;

  if not found or not v_cfg.is_active or v_cfg.point_cost <= 0 then
    raise exception 'ADDON_NOT_ACTIVE';
  end if;

  -- Check all active entitlements regardless of `package_code` (blocks cross-package conflicts).
  select
    coalesce(bool_or(coalesce((e.features->>'photoBooth')::boolean, false)), false),
    coalesce(bool_or(coalesce((e.features->>'photoWall')::boolean, false)), false)
  into v_has_booth, v_has_wall
  from public.entitlements as e
  where e.workspace_id = p_workspace_id
    and e.invitation_id = p_invitation_id
    and e.is_active = true
    and (e.expires_at is null or e.expires_at > now());

  if p_addon_code = 'photobooth' and v_has_booth then
    raise exception 'ADDON_CONFLICT_PHOTOBOOTH';
  end if;
  if p_addon_code = 'photowall' and v_has_wall then
    raise exception 'ADDON_CONFLICT_PHOTOWALL';
  end if;
  if p_addon_code = 'photobooth_bundle' then
    if v_has_booth and v_has_wall then
      raise exception 'ADDON_CONFLICT_BOTH';
    elsif v_has_booth then
      raise exception 'ADDON_CONFLICT_PARTIAL_BUNDLE_BOOTH';
    elsif v_has_wall then
      raise exception 'ADDON_CONFLICT_PARTIAL_BUNDLE_WALL';
    end if;
  end if;

  -- Reserve points atomically (reuses existing migration 040 RPC).
  perform public.reseller_point_reserve(
    p_workspace_id,
    v_cfg.point_cost,
    'invitation_addon',
    p_invitation_id::text,
    p_reserve_key,
    left('Reservasi ' || v_cfg.point_cost || ' poin untuk ' || v_cfg.name || ' (' || v_inv.slug || ')', 500),
    p_actor_user_id,
    jsonb_build_object('slug', v_inv.slug, 'addonCode', p_addon_code, 'pointCost', v_cfg.point_cost)
  );

  -- Insert entitlement inside the SAME transaction (protected by partial unique indexes).
  v_pkg_code := 'reseller-addon-' || p_addon_code;
  insert into public.entitlements (
    workspace_id,
    invitation_id,
    source_type,
    source_ref,
    package_code,
    features,
    expires_at,
    is_active,
    granted_by
  ) values (
    p_workspace_id,
    p_invitation_id,
    'override',
    p_consume_key,
    v_pkg_code,
    v_cfg.features,
    null,
    true,
    p_actor_user_id
  );

  -- Finalize point consumption inside the SAME transaction; any error rolls back all steps.
  select * into v_consume_row
  from public.reseller_point_consume(
    p_workspace_id,
    v_cfg.point_cost,
    'invitation_addon',
    p_invitation_id::text,
    p_consume_key,
    left('Pembelian ' || v_cfg.name || ' (' || v_inv.slug || ', ' || v_cfg.point_cost || ' poin)', 500),
    p_actor_user_id,
    jsonb_build_object('slug', v_inv.slug, 'addonCode', p_addon_code, 'pointCost', v_cfg.point_cost, 'features', v_cfg.features)
  );

  return query select
    p_addon_code,
    v_cfg.point_cost,
    v_cfg.features,
    v_consume_row.balance_points,
    v_consume_row.reserved_points,
    v_consume_row.available_points,
    v_consume_row.duplicate;
end;
$$;

revoke all on function public.reseller_purchase_addon_atomic(uuid, uuid, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.reseller_purchase_addon_atomic(uuid, uuid, text, uuid, text, text) to service_role;
