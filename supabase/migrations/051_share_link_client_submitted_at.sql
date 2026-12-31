-- Migration 051: Track client handoff submission timestamp on invitation_edit_links
-- Additive, idempotent schema update for public.invitation_edit_links:
--   1. Add nullable client_submitted_at timestamptz column so "Selesai & Serahkan"
--      persists server-side and resets to NULL when the client edits content or media again.
--
-- Rollback guide (manual, only if ever needed):
--   DROP INDEX IF EXISTS public.invitation_edit_links_client_submitted_idx;
--   ALTER TABLE public.invitation_edit_links DROP COLUMN IF EXISTS client_submitted_at;

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'invitation_edit_links'
  ) THEN
    ALTER TABLE public.invitation_edit_links
      ADD COLUMN IF NOT EXISTS client_submitted_at timestamptz NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS invitation_edit_links_client_submitted_idx
  ON public.invitation_edit_links (invitation_id, client_submitted_at DESC)
  WHERE client_submitted_at IS NOT NULL AND revoked_at IS NULL;

COMMIT;
