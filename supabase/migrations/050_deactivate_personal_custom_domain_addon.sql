-- ============================================================================
-- Migration 050: Deactivate Personal Custom Domain Add-on (`addon-custom-domain`)
-- ============================================================================
-- STATUS: READY FOR REVIEW (DO NOT EXECUTE ON LIVE DB WITHOUT APPROVAL).
-- Safety & Backward Compatibility:
--   - Strictly additive / non-destructive: NEVER drops tables, columns, or
--     historical `orders` / `entitlements` rows.
--   - Does NOT modify reseller / white-label custom domain tables or columns
--     (`invitations.custom_domain*`, `whitelabel_domains`, etc.).
--   - Existing paid `addon-custom-domain` entitlements remain intact.
-- ============================================================================

update public.packages
   set is_active = false,
       is_featured = false,
       updated_at = now()
 where code = 'addon-custom-domain';
