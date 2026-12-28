-- Migration 047: Unified Guest Management Renaissance
-- Additive, idempotent schema updates for:
--   1. Granular delegated client scopes on public.invitation_edit_links
--   2. Invitation-level message template & RSVP rules on public.invitations
--   3. Honest share/tracking/attendance columns on public.guest_links
--   4. Updated timestamp on public.rsvp_guests
--   5. Safe trigger refinement for guest_links_protect_category()
--
-- Rollback guide (manual, only if ever needed before production data uses these columns):
--   ALTER TABLE public.invitations DROP COLUMN IF EXISTS guest_message_template, DROP COLUMN IF EXISTS rsvp_settings;
--   ALTER TABLE public.guest_links DROP COLUMN IF EXISTS phone, DROP COLUMN IF EXISTS wa_message,
--     DROP COLUMN IF EXISTS companion_allowance, DROP COLUMN IF EXISTS share_state,
--     DROP COLUMN IF EXISTS copied_at, DROP COLUMN IF EXISTS shared_at,
--     DROP COLUMN IF EXISTS attended_at, DROP COLUMN IF EXISTS updated_at;
--   ALTER TABLE public.rsvp_guests DROP COLUMN IF EXISTS updated_at;

BEGIN;

-- 1. Expand delegated edit-link scopes while keeping legacy ('content', 'media') intact.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'invitation_edit_links'
  ) THEN
    ALTER TABLE public.invitation_edit_links
      DROP CONSTRAINT IF EXISTS invitation_edit_links_scopes_check;

    ALTER TABLE public.invitation_edit_links
      ADD CONSTRAINT invitation_edit_links_scopes_check
      CHECK (
        scopes <@ ARRAY[
          'content',
          'media',
          'guests_read',
          'guests_write',
          'guests_delete',
          'guests_import_export',
          'guests_share',
          'rsvp_read',
          'message_edit'
        ]::text[]
      );
  END IF;
END $$;

-- 2. Invitation-level single source of truth for WhatsApp message template & RSVP rules.
-- Stored on public.invitations so template switches & design edits never wipe guest settings.
ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS guest_message_template text,
  ADD COLUMN IF NOT EXISTS rsvp_settings jsonb NOT NULL DEFAULT jsonb_build_object(
    'isOpen', true,
    'allowChanges', true,
    'deadlineDate', null,
    'deadlineNote', '',
    'maxGuestsPerResponse', 5
  );

-- 3. Unified guest directory tracking columns on public.guest_links.
ALTER TABLE public.guest_links
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS wa_message text,
  ADD COLUMN IF NOT EXISTS companion_allowance integer,
  ADD COLUMN IF NOT EXISTS share_state text NOT NULL DEFAULT 'not_shared',
  ADD COLUMN IF NOT EXISTS copied_at timestamptz,
  ADD COLUMN IF NOT EXISTS shared_at timestamptz,
  ADD COLUMN IF NOT EXISTS attended_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'guest_links_share_state_check'
  ) THEN
    ALTER TABLE public.guest_links
      ADD CONSTRAINT guest_links_share_state_check
      CHECK (share_state IN ('not_shared', 'copied', 'marked_shared'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'guest_links_companion_allowance_check'
  ) THEN
    ALTER TABLE public.guest_links
      ADD CONSTRAINT guest_links_companion_allowance_check
      CHECK (companion_allowance IS NULL OR (companion_allowance >= 1 AND companion_allowance <= 20));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_guest_links_invitation_share_state
  ON public.guest_links (invitation_id, share_state);

CREATE INDEX IF NOT EXISTS idx_guest_links_invitation_attended
  ON public.guest_links (invitation_id)
  WHERE attended_at IS NOT NULL;

-- 4. Track updates on RSVP responses (e.g. when a verified guest changes attendance).
ALTER TABLE public.rsvp_guests
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 5. Refine guest_links_protect_category() trigger so authenticated RLS-gated owners/editors
-- can manage phone / directory fields while keeping anon blocked and locking sensitive token &
-- automated-WA audit fields against non-service writes.
CREATE OR REPLACE FUNCTION public.guest_links_protect_category()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Anonymous visitors may never mutate guest directory columns or tokens.
  IF auth.role() = 'anon' THEN
    RAISE EXCEPTION 'Anonymous updates to guest_links are not permitted';
  END IF;

  -- Authenticated users (already gated by RLS workspace membership) may update
  -- directory fields (name, phone, category, side, relation, personal_note,
  -- companion_allowance, share_state, copied_at, shared_at, attended_at, is_featured)
  -- but cannot tamper with access tokens or automated provider delivery fields.
  IF TG_OP = 'UPDATE' THEN
    NEW.access_token := OLD.access_token;
    NEW.qr_token := OLD.qr_token;
    NEW.wa_status := OLD.wa_status;
    NEW.wa_sent_at := OLD.wa_sent_at;
    NEW.wa_message_id := OLD.wa_message_id;
    NEW.wa_error := OLD.wa_error;
    NEW.updated_at := now();
  END IF;

  RETURN NEW;
END;
$$;

COMMIT;
