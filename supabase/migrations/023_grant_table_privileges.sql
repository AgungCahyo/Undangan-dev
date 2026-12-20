-- ============================================================================
-- Migration 023: Explicit Least-Privilege GRANTs for All Public Tables
-- ============================================================================
-- Fixes PostgreSQL 42501 errors such as:
--   "permission denied for table packages"
-- PostgreSQL checks table-level GRANT privileges BEFORE evaluating RLS
-- policies. Run this in Supabase SQL Editor if your database was initialized
-- without explicit GRANTs for `service_role`, `authenticated`, or `anon`.
-- Safe & idempotent to run multiple times.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

revoke all on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.templates,
  public.template_versions,
  public.invitations,
  public.invitation_revisions,
  public.guest_categories,
  public.invitation_events,
  public.invitation_assets,
  public.guest_links,
  public.rsvp_guests,
  public.wishes,
  public.photobooth_photos,
  public.rundown_items,
  public.game_scores,
  public.app_settings,
  public.packages,
  public.orders,
  public.order_events,
  public.entitlements,
  public.audit_logs
from anon, authenticated;

-- Server-side service_role: full DML (bypasses RLS) + sequences
grant select, insert, update, delete on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.templates,
  public.template_versions,
  public.invitations,
  public.invitation_revisions,
  public.guest_categories,
  public.invitation_events,
  public.invitation_assets,
  public.guest_links,
  public.rsvp_guests,
  public.wishes,
  public.photobooth_photos,
  public.rundown_items,
  public.game_scores,
  public.app_settings,
  public.packages,
  public.orders,
  public.order_events,
  public.entitlements,
  public.audit_logs
to service_role;

grant usage, select on all sequences in schema public to service_role;

-- Anonymous public reads only (further scoped by RLS policies)
grant select on
  public.templates,
  public.template_versions,
  public.packages,
  public.wishes,
  public.photobooth_photos
to anon;

-- Authenticated users: least-privilege DML matching RLS policies & app code
grant select, update on public.profiles to authenticated;
grant select, update on public.workspaces to authenticated;
grant select, insert, update, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.templates to authenticated;
grant select, insert, update, delete on public.template_versions to authenticated;
grant select, insert, update, delete on public.invitations to authenticated;
grant select, insert on public.invitation_revisions to authenticated;
grant select, insert, update, delete on public.guest_categories to authenticated;
grant select, insert, update, delete on public.invitation_events to authenticated;
grant select, insert, update, delete on public.invitation_assets to authenticated;
grant select, insert, update, delete on public.guest_links to authenticated;
grant select, delete on public.rsvp_guests to authenticated;
grant select, update, delete on public.wishes to authenticated;
grant select, update, delete on public.photobooth_photos to authenticated;
grant select, insert, update, delete on public.rundown_items to authenticated;
grant select on public.game_scores to authenticated;
grant select, insert, update, delete on public.packages to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_events to authenticated;
grant select, insert, update, delete on public.entitlements to authenticated;
grant select, insert on public.audit_logs to authenticated;

grant usage, select on all sequences in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
