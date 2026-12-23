-- ============================================================================
-- Migration 039: Automatic Midtrans Payments for Reseller Point Orders
-- ============================================================================
-- Extends `public.reseller_point_orders` (strictly separate from Personal
-- `public.orders`) with nullable Midtrans Snap & tracking columns so reseller
-- point top-ups can settle automatically via verified Midtrans webhooks and
-- status sync, while keeping manual admin verification as a safe fallback.
--
-- Non-destructive & idempotent.
-- ============================================================================

alter table public.reseller_point_orders
  add column if not exists payment_provider text not null default 'manual'
    check (payment_provider in ('manual', 'midtrans')),
  add column if not exists payment_ref text,
  add column if not exists snap_token text,
  add column if not exists snap_redirect_url text,
  add column if not exists paid_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists reseller_point_orders_provider_ref_idx
  on public.reseller_point_orders (payment_provider, payment_ref)
  where payment_ref is not null;

-- Track processed Midtrans webhook events separately for reseller point orders
-- to guarantee replay protection and auditability without mixing with Personal `order_events`.
create table if not exists public.reseller_point_order_events (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.reseller_point_orders (id) on delete cascade,
  event_id    text not null unique check (char_length(btrim(event_id)) between 1 and 180),
  provider    text not null default 'midtrans',
  status      text not null,
  amount_idr  bigint,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists reseller_point_order_events_order_idx
  on public.reseller_point_order_events (order_id, created_at desc);

alter table public.reseller_point_order_events enable row level security;

drop policy if exists "reseller_point_order_events_admin_read" on public.reseller_point_order_events;
create policy "reseller_point_order_events_admin_read"
  on public.reseller_point_order_events for select to authenticated
  using (public.is_platform_admin());

revoke insert, update, delete on public.reseller_point_order_events from anon, authenticated;
grant select on public.reseller_point_order_events to authenticated;
grant all on public.reseller_point_order_events to service_role;
