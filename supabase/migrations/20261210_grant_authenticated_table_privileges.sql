-- =============================================================================
-- Migration: 20261210_grant_authenticated_table_privileges.sql
-- Purpose: Ensure the `authenticated` role holds table-level SQL privileges
--          (`SELECT`, `INSERT`, `UPDATE`) on `public` tables so PostgreSQL
--          evaluates Row-Level Security (RLS) policies instead of returning
--          `permission denied for table ...` at the privilege check stage.
-- Safe to run multiple times (idempotent).
-- =============================================================================

BEGIN;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.items TO authenticated;
GRANT SELECT, UPDATE ON public.item_internal_records TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.item_private_proofs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.claims TO authenticated;
GRANT SELECT ON public.audit_log TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;

COMMIT;
