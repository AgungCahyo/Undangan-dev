-- Migration 048: Ensure public.guest_links supports free-text guest groups cleanly
-- Additive, idempotent migration:
--   1. Ensure `category_key` column exists for multi-tenant custom guest group labels
--   2. Relax legacy `category` NOT NULL + `'kudus'|'wonogiri'` CHECK while preserving
--      default `'kudus'` for legacy /agung-tika workflows
--   3. Keep `guest_links_protect_server_fields` and `guest_links_protect_category` compatible
--      with authenticated workspace owners/editors adding guests via API

BEGIN;

ALTER TABLE public.guest_links
  ADD COLUMN IF NOT EXISTS category_key text;

ALTER TABLE public.guest_links
  DROP CONSTRAINT IF EXISTS guest_links_category_check;

ALTER TABLE public.guest_links
  ALTER COLUMN category DROP NOT NULL;

COMMIT;
