-- Migration 049: Share link dynamic event expiry & moderation scopes
-- Additive, idempotent schema update for public.invitation_edit_links:
--   1. Add 'wishes_moderate' and 'photos_moderate' to invitation_edit_links_scopes_check.
--   2. Add expiry_mode ('fixed' | 'event_plus_30') with default 'fixed' so legacy links
--      keep their existing fixed expires_at and scopes unchanged.
--
-- Rollback guide (manual, only if ever needed before production data uses these values):
--   ALTER TABLE public.invitation_edit_links DROP COLUMN IF EXISTS expiry_mode;
--   (Restore scopes check from migration 047 after removing new scope values from rows.)

BEGIN;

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
          'message_edit',
          'wishes_moderate',
          'photos_moderate'
        ]::text[]
      );

    ALTER TABLE public.invitation_edit_links
      ADD COLUMN IF NOT EXISTS expiry_mode text NOT NULL DEFAULT 'fixed';

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'invitation_edit_links_expiry_mode_check'
    ) THEN
      ALTER TABLE public.invitation_edit_links
        ADD CONSTRAINT invitation_edit_links_expiry_mode_check
        CHECK (expiry_mode IN ('fixed', 'event_plus_30'));
    END IF;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS invitation_edit_links_event_expiry_idx
  ON public.invitation_edit_links (invitation_id)
  WHERE expiry_mode = 'event_plus_30' AND revoked_at IS NULL;

COMMIT;
