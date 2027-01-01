-- Migration 054: Store AES-256-GCM encrypted edit link tokens so resellers can re-copy
-- and resend active client edit links via WhatsApp without re-generating a new token.
-- Additive, idempotent schema update on public.invitation_edit_links.
-- Plaintext tokens are NEVER stored in the database; token_hash remains the sole lookup key.
--
-- Rollback (if ever needed):
--   ALTER TABLE public.invitation_edit_links DROP COLUMN IF EXISTS token_cipher;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'invitation_edit_links'
  ) THEN
    ALTER TABLE public.invitation_edit_links
      ADD COLUMN IF NOT EXISTS token_cipher text NULL;
  END IF;
END $$;
