-- =============================================================================
-- Migration: 20261209_phase1_phase2_privacy_handover.sql
-- Purpose: Safely upgrade an existing FOUND Supabase database to Phase 1 (Privacy
--          Isolation + Public View + RLS Hardening) and Phase 2 (Two-Step Handover
--          Integrity + Single Active Approved Claim + Competing Claim Resolution).
-- Safe to run multiple times (idempotent).
-- =============================================================================

BEGIN;

-- 1. Create `public.item_internal_records` to isolate internal/PII metadata
CREATE TABLE IF NOT EXISTS public.item_internal_records (
  item_id text PRIMARY KEY REFERENCES public.items(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reporter_name text NOT NULL,
  custodian_holder text NOT NULL DEFAULT 'Main Gate Security Office',
  suspicious_flag jsonb,
  handover_record jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Backfill existing internal columns from `public.items` if they still exist
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'items'
      AND column_name = 'reporter_name'
  ) THEN
    INSERT INTO public.item_internal_records (
      item_id, reporter_id, reporter_name, custodian_holder, suspicious_flag, handover_record, updated_at
    )
    SELECT
      id,
      reporter_id,
      COALESCE(reporter_name, 'Campus Member'),
      COALESCE(custodian_holder, 'Main Gate Security Office'),
      suspicious_flag,
      handover_record,
      updated_at
    FROM public.items
    ON CONFLICT (item_id) DO NOTHING;

    ALTER TABLE public.items
      DROP COLUMN IF EXISTS reporter_name,
      DROP COLUMN IF EXISTS custodian_holder,
      DROP COLUMN IF EXISTS suspicious_flag,
      DROP COLUMN IF EXISTS handover_record;
  END IF;
END $$;

-- 3. Create public-safe view exposing ONLY the 14 public fields
CREATE OR REPLACE VIEW public.public_items AS
SELECT
  id,
  type,
  title,
  category,
  description,
  color,
  date,
  time,
  location,
  location_detail,
  photo_url,
  status,
  created_at,
  updated_at
FROM public.items;

REVOKE ALL ON public.public_items FROM PUBLIC;
GRANT SELECT ON public.public_items TO anon, authenticated;

-- 4. Lock down base tables from anon and restrict `items` SELECT to reporter/staff
REVOKE ALL ON public.items FROM anon;
REVOKE ALL ON public.item_internal_records FROM anon;
REVOKE ALL ON public.item_private_proofs FROM anon;
REVOKE ALL ON public.claims FROM anon;
REVOKE ALL ON public.audit_log FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.profiles FROM anon;

ALTER TABLE public.item_internal_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "items_public_read" ON public.items;
DROP POLICY IF EXISTS "items_select_reporter_or_staff" ON public.items;
CREATE POLICY "items_select_reporter_or_staff"
  ON public.items FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_staff());

DROP POLICY IF EXISTS "internal_select_staff_only" ON public.item_internal_records;
CREATE POLICY "internal_select_staff_only"
  ON public.item_internal_records FOR SELECT
  USING (public.is_staff());

DROP POLICY IF EXISTS "internal_update_staff_only" ON public.item_internal_records;
CREATE POLICY "internal_update_staff_only"
  ON public.item_internal_records FOR UPDATE
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Remove direct client INSERT on audit_log (audit entries come from trusted RPCs)
DROP POLICY IF EXISTS "audit_insert_authenticated_actor" ON public.audit_log;

-- 5. Enforce strictly ONE active 'Approved for Handover' claim per item
CREATE UNIQUE INDEX IF NOT EXISTS uq_claims_one_active_approved_per_item
  ON public.claims (item_id)
  WHERE status = 'Approved for Handover';

COMMIT;

-- After running this migration, also re-run Sections 5, 6, and 7 of supabase/schema.sql
-- so all hardened triggers and RPCs (`approve_claim_for_handover`, `confirm_physical_handover`,
-- `create_item_report`, `submit_ownership_claim`, `flag_item_report`, `clear_item_flag`)
-- are updated in place.
