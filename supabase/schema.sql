-- =============================================================================
-- FOUND — RNS Institute of Technology (RNSIT), Bengaluru
-- Supabase PostgreSQL Schema, Strict Row-Level Security (RLS),
-- Trusted Audit RPCs, Public Realtime Feed, Two-Step Handover & Storage Policies
-- =============================================================================
-- Security & Integrity Guarantees Enforced at the Database Layer:
--   1. Public Privacy Separation:
--      - `public.public_items` view exposes ONLY the 14 public-safe columns
--        needed for Explore and Item Detail (no reporter_id, reporter_name,
--        private_details, custodian_holder, suspicious_flag, or handover_record).
--      - `public.public_item_events` broadcasts minimal zero-PII change pings
--        (`item_id`, `event_type`, `status`) so unrelated students and guests
--        receive live cross-device Realtime updates without relaxing RLS on
--        `public.items`.
--      - Direct `SELECT` on `public.items` is restricted to the reporter or staff.
--      - `public.item_private_proofs` isolates `private_details` (reporter/staff).
--      - `public.item_internal_records` isolates `reporter_name`,
--        `custodian_holder`, `suspicious_flag`, and `handover_record` (staff).
--   2. Sealed Claim Evidence:
--      - `claims.private_evidence` and `claims.handover_pin` are readable ONLY
--        by the claimant and authorized custodians/admins.
--   3. Two-Step Handover Integrity:
--      - Partial unique index guarantees at most ONE active `'Approved for Handover'`
--        claim per item.
--      - `approve_claim_for_handover()` locks BOTH the claim and the item, checks
--        item status, generates the 6-digit PIN exclusively on the server, and
--        NEVER marks the item `Returned`.
--      - `confirm_physical_handover()` locks the item + claim + internal record,
--        verifies item is not already `Returned`, verifies the claim matches
--        `approvedClaimId`, checks PIN server-side, marks item `Returned`, and
--        atomically rejects/invalidates competing claims.
--      - `BEFORE UPDATE` trigger blocks any direct status='Returned' bypass.
--   4. Institutional Auth & Trusted Audit Trail:
--      - Signups are restricted to `@rnsit.ac.in` addresses at the database layer;
--        `verified_email` requires actual `auth.users.email_confirmed_at`.
--      - `audit_log` has NO direct client INSERT/UPDATE/DELETE RLS policies;
--        every audit entry is generated inside `SECURITY DEFINER` RPCs using
--        the authenticated `public.profiles.role`.
--   5. Safe Media Uploads & Cleanup:
--      - `items.photo_url` rejects Base64 `data:` URIs at the DB layer.
--      - Supabase Storage bucket `item-photos` enforces 3 MB max size,
--        JPEG/PNG/WebP MIME allowlist, and user-folder ownership RLS.
--      - Withdrawing a report clears `photo_url` and returns the removed URL so
--        the client can remove the Storage object.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Custom Enum Types (Idempotent)
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.report_type AS ENUM ('lost', 'found');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.item_status AS ENUM (
    'Reported',
    'Potential Match',
    'Returned',
    'Closed/Withdrawn'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.claim_status AS ENUM (
    'Submitted',
    'Under Verification',
    'Approved for Handover',
    'Rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('student', 'faculty', 'custodian', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_action AS ENUM (
    'REPORT_CREATED',
    'REPORT_UPDATED',
    'REPORT_WITHDRAWN',
    'REPORT_FLAGGED',
    'REPORT_FLAG_CLEARED',
    'CLAIM_SUBMITTED',
    'CLAIM_UNDER_VERIFICATION',
    'CLAIM_APPROVED_FOR_HANDOVER',
    'CLAIM_REJECTED',
    'PHYSICAL_HANDOVER_CONFIRMED',
    'ROLE_ASSIGNED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- 2a. Campus Profiles (linked to Supabase Auth; institutional @rnsit.ac.in domain enforced)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL UNIQUE CHECK (lower(email) LIKE '%@rnsit.ac.in'),
  usn_or_dept text NOT NULL DEFAULT 'RNSIT Campus Member',
  role public.user_role NOT NULL DEFAULT 'student',
  verified_email boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2b. Core Item Reports (public-safe attributes + reporter_id owner key only;
--     direct SELECT is RLS-restricted to reporter/staff; public reads use public_items view)
CREATE TABLE IF NOT EXISTS public.items (
  id text PRIMARY KEY,
  type public.report_type NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  color text NOT NULL DEFAULT '',
  date date NOT NULL,
  time text NOT NULL,
  location text NOT NULL,
  location_detail text NOT NULL DEFAULT 'General Area',
  photo_url text CHECK (
    photo_url IS NULL
    OR (photo_url ~* '^https?://' AND photo_url !~* '^data:')
  ),
  status public.item_status NOT NULL DEFAULT 'Reported',
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2c. Public Zero-PII Event Feed for Cross-Device Realtime Updates
--     Written exclusively by DB trigger on `public.items`. Contains NO reporter_id,
--     private_details, moderation flags, or handover metadata.
CREATE TABLE IF NOT EXISTS public.public_item_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('INSERT', 'UPDATE', 'DELETE')),
  status public.item_status NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2d. Internal Custody, Moderation & Handover Metadata (NEVER exposed publicly)
CREATE TABLE IF NOT EXISTS public.item_internal_records (
  item_id text PRIMARY KEY REFERENCES public.items(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reporter_name text NOT NULL,
  custodian_holder text NOT NULL DEFAULT 'Main Gate Security Office',
  suspicious_flag jsonb,
  handover_record jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2e. Sealed Private Ownership Proofs (isolated table for strict privacy)
CREATE TABLE IF NOT EXISTS public.item_private_proofs (
  item_id text PRIMARY KEY REFERENCES public.items(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  private_details text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2f. Ownership Claims (private_evidence + handover_pin protected via strict RLS)
CREATE TABLE IF NOT EXISTS public.claims (
  id text PRIMARY KEY,
  item_id text NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  claimant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  claimant_name text NOT NULL,
  claimant_email text NOT NULL,
  private_evidence text NOT NULL,
  identifying_marks text NOT NULL DEFAULT '',
  status public.claim_status NOT NULL DEFAULT 'Submitted',
  reviewed_by text,
  review_note text,
  handover_pin text,
  handover_desk text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2g. Immutable Audit Trail
CREATE TABLE IF NOT EXISTS public.audit_log (
  id text PRIMARY KEY,
  timestamp timestamptz NOT NULL DEFAULT now(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name text NOT NULL,
  actor_role public.user_role NOT NULL,
  action public.audit_action NOT NULL,
  target_id text NOT NULL,
  summary text NOT NULL
);

-- 2h. User Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  link text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Public-Safe View (Explicit Safe Projection — Zero PII / Internal Metadata)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 4. Indexes & Integrity Constraints
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_items_type_status ON public.items (type, status);
CREATE INDEX IF NOT EXISTS idx_items_location ON public.items (location);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items (category);
CREATE INDEX IF NOT EXISTS idx_items_reporter ON public.items (reporter_id);
CREATE INDEX IF NOT EXISTS idx_public_events_created ON public.public_item_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_internal_reporter ON public.item_internal_records (reporter_id);
CREATE INDEX IF NOT EXISTS idx_claims_item ON public.claims (item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant ON public.claims (claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON public.claims (status);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.audit_log (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_target ON public.audit_log (target_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);

-- Phase 2 Integrity: Only ONE active 'Approved for Handover' claim per item
CREATE UNIQUE INDEX IF NOT EXISTS uq_claims_one_active_approved_per_item
  ON public.claims (item_id)
  WHERE status = 'Approved for Handover';

-- -----------------------------------------------------------------------------
-- 5. Security Helper Functions & Triggers
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('custodian', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', false);
$$;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_items_updated_at ON public.items;
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_internal_updated_at ON public.item_internal_records;
CREATE TRIGGER trg_internal_updated_at
  BEFORE UPDATE ON public.item_internal_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_proofs_updated_at ON public.item_private_proofs;
CREATE TRIGGER trg_proofs_updated_at
  BEFORE UPDATE ON public.item_private_proofs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_claims_updated_at ON public.claims;
CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Emit a minimal, zero-PII public change event whenever `public.items` changes
-- so all connected students & guests receive live Realtime refreshes safely.
CREATE OR REPLACE FUNCTION public.emit_public_item_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    INSERT INTO public.public_item_events (item_id, event_type, status)
    VALUES (OLD.id, 'DELETE', OLD.status);
    RETURN OLD;
  END IF;

  INSERT INTO public.public_item_events (item_id, event_type, status)
  VALUES (NEW.id, TG_OP, NEW.status);

  -- Keep event log bounded by pruning entries older than 7 days
  DELETE FROM public.public_item_events
  WHERE created_at < now() - interval '7 days';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_emit_public_item_event ON public.items;
CREATE TRIGGER trg_emit_public_item_event
  AFTER INSERT OR UPDATE OR DELETE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.emit_public_item_event();

-- Auto-provision profile on Supabase Auth signup:
--   1. Rejects non-@rnsit.ac.in institutional emails at the database layer.
--   2. ALWAYS defaults role to 'student'.
--   3. Sets verified_email ONLY from actual auth.users.email_confirmed_at.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(trim(COALESCE(NEW.email, '')));
  v_name text := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1),
    'RNSIT Member'
  );
  v_usn text := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'usn_or_dept'), ''),
    'RNSIT Campus Member'
  );
  v_confirmed boolean;
BEGIN
  IF v_email NOT LIKE '%@rnsit.ac.in' THEN
    RAISE EXCEPTION 'Registration is restricted to institutional @rnsit.ac.in email addresses.';
  END IF;

  v_confirmed := NEW.email_confirmed_at IS NOT NULL;

  INSERT INTO public.profiles (id, name, email, usn_or_dept, role, verified_email)
  VALUES (
    NEW.id,
    v_name,
    v_email,
    v_usn,
    'student',
    v_confirmed
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sync verified_email when Supabase Auth confirms an email address
CREATE OR REPLACE FUNCTION public.handle_auth_user_email_confirmed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email_confirmed_at IS DISTINCT FROM OLD.email_confirmed_at THEN
    UPDATE public.profiles
    SET verified_email = (
      NEW.email_confirmed_at IS NOT NULL
      AND lower(COALESCE(NEW.email, '')) LIKE '%@rnsit.ac.in'
    )
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_email_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_email_confirmed();

-- Guard profile updates: prevent non-admin role/email/verified_email tampering
CREATE OR REPLACE FUNCTION public.guard_profile_updates()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized: role cannot be self-modified.';
    END IF;
    IF NEW.verified_email IS DISTINCT FROM OLD.verified_email THEN
      RAISE EXCEPTION 'Unauthorized: verified_email is controlled by email confirmation.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Unauthorized: email must be changed through Supabase Auth.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_updates ON public.profiles;
CREATE TRIGGER trg_guard_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_updates();

-- Enforce Handover Rule + immutable item columns at the database trigger layer:
-- 1. No direct UPDATE may transition an item to `Returned`; it MUST go through
--    `confirm_physical_handover()` after server-side PIN verification.
-- 2. Non-staff reporters cannot mutate `id`, `type`, `reporter_id`, or `created_at`.
CREATE OR REPLACE FUNCTION public.enforce_handover_and_item_guards()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'Returned' AND OLD.status IS DISTINCT FROM 'Returned' THEN
    IF current_setting('app.handover_rpc', true) IS DISTINCT FROM 'confirmed' THEN
      RAISE EXCEPTION 'Handover Rule violation: items can only become Returned via confirm_physical_handover() after PIN confirmation.';
    END IF;
  END IF;

  IF OLD.status = 'Returned' AND NEW.status IS DISTINCT FROM 'Returned' THEN
    RAISE EXCEPTION 'Handover Rule violation: a Returned item cannot be reverted.';
  END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_staff() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.type IS DISTINCT FROM OLD.type
      OR NEW.reporter_id IS DISTINCT FROM OLD.reporter_id
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Unauthorized: immutable item fields cannot be modified.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_handover_rule ON public.items;
DROP TRIGGER IF EXISTS trg_enforce_handover_and_item_guards ON public.items;
CREATE TRIGGER trg_enforce_handover_and_item_guards
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_handover_and_item_guards();

-- Guard notification updates: owners may only toggle `read`
CREATE OR REPLACE FUNCTION public.guard_notification_updates()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_staff() THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.message IS DISTINCT FROM OLD.message
      OR NEW.link IS DISTINCT FROM OLD.link
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Unauthorized: only notification read state may be updated.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_notification_updates ON public.notifications;
CREATE TRIGGER trg_guard_notification_updates
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.guard_notification_updates();

-- -----------------------------------------------------------------------------
-- 6. Row-Level Security (RLS) Policies & Role Grants
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_item_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_internal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_private_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Grant base table privileges to `authenticated` so RLS policies govern row access
-- (PostgREST checks SQL GRANTs before evaluating RLS policies)
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.items TO authenticated;
GRANT SELECT, UPDATE ON public.item_internal_records TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.item_private_proofs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.claims TO authenticated;
GRANT SELECT ON public.audit_log TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;

-- Restrict direct anon access to base tables (anon reads public_items view & public_item_events only)
REVOKE ALL ON public.items FROM anon;
REVOKE ALL ON public.item_internal_records FROM anon;
REVOKE ALL ON public.item_private_proofs FROM anon;
REVOKE ALL ON public.claims FROM anon;
REVOKE ALL ON public.audit_log FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.profiles FROM anon;

REVOKE ALL ON public.public_item_events FROM PUBLIC;
GRANT SELECT ON public.public_item_events TO anon, authenticated;

-- ---- public_item_events (READ-ONLY public change pings; trigger-written only) ----
DROP POLICY IF EXISTS "public_item_events_read_all" ON public.public_item_events;
CREATE POLICY "public_item_events_read_all"
  ON public.public_item_events FOR SELECT
  USING (true);

-- ---- profiles ----
DROP POLICY IF EXISTS "profiles_select_self_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_self_or_staff"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_staff());

DROP POLICY IF EXISTS "profiles_update_self_no_role_escalation" ON public.profiles;
CREATE POLICY "profiles_update_self_no_role_escalation"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = public.current_user_role()
  );

-- ---- items (Direct SELECT restricted to reporter or staff; public uses public_items view) ----
DROP POLICY IF EXISTS "items_public_read" ON public.items;
DROP POLICY IF EXISTS "items_select_reporter_or_staff" ON public.items;
CREATE POLICY "items_select_reporter_or_staff"
  ON public.items FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_staff());

DROP POLICY IF EXISTS "items_authenticated_insert" ON public.items;
CREATE POLICY "items_authenticated_insert"
  ON public.items FOR INSERT
  WITH CHECK (
    auth.uid() = reporter_id
    AND status IN ('Reported', 'Potential Match')
  );

DROP POLICY IF EXISTS "items_reporter_or_staff_update" ON public.items;
CREATE POLICY "items_reporter_or_staff_update"
  ON public.items FOR UPDATE
  USING (
    (auth.uid() = reporter_id AND status NOT IN ('Returned', 'Closed/Withdrawn'))
    OR public.is_staff()
  )
  WITH CHECK (
    (
      auth.uid() = reporter_id
      AND status IN ('Reported', 'Potential Match', 'Closed/Withdrawn')
    )
    OR public.is_staff()
  );

-- ---- item_internal_records (STRICTLY STAFF-ONLY for moderation, reporter name, custodian & handover metadata) ----
DROP POLICY IF EXISTS "internal_select_staff_only" ON public.item_internal_records;
CREATE POLICY "internal_select_staff_only"
  ON public.item_internal_records FOR SELECT
  USING (public.is_staff());

DROP POLICY IF EXISTS "internal_update_staff_only" ON public.item_internal_records;
CREATE POLICY "internal_update_staff_only"
  ON public.item_internal_records FOR UPDATE
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- ---- item_private_proofs (STRICT PROTECTION FOR private_details) ----
DROP POLICY IF EXISTS "proofs_select_reporter_or_staff" ON public.item_private_proofs;
CREATE POLICY "proofs_select_reporter_or_staff"
  ON public.item_private_proofs FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_staff());

DROP POLICY IF EXISTS "proofs_insert_reporter_or_staff" ON public.item_private_proofs;
CREATE POLICY "proofs_insert_reporter_or_staff"
  ON public.item_private_proofs FOR INSERT
  WITH CHECK (auth.uid() = reporter_id OR public.is_staff());

DROP POLICY IF EXISTS "proofs_update_reporter_or_staff" ON public.item_private_proofs;
CREATE POLICY "proofs_update_reporter_or_staff"
  ON public.item_private_proofs FOR UPDATE
  USING (
    (
      auth.uid() = reporter_id
      AND EXISTS (
        SELECT 1 FROM public.items i
        WHERE i.id = item_id
          AND i.status NOT IN ('Returned', 'Closed/Withdrawn')
      )
    )
    OR public.is_staff()
  )
  WITH CHECK (
    (auth.uid() = reporter_id) OR public.is_staff()
  );

-- ---- claims (STRICT PROTECTION FOR private_evidence & handover_pin) ----
DROP POLICY IF EXISTS "claims_select_claimant_or_staff" ON public.claims;
CREATE POLICY "claims_select_claimant_or_staff"
  ON public.claims FOR SELECT
  USING (auth.uid() = claimant_id OR public.is_staff());

DROP POLICY IF EXISTS "claims_insert_authenticated_claimant" ON public.claims;
CREATE POLICY "claims_insert_authenticated_claimant"
  ON public.claims FOR INSERT
  WITH CHECK (
    auth.uid() = claimant_id
    AND status = 'Submitted'
    AND handover_pin IS NULL
    AND reviewed_by IS NULL
    AND review_note IS NULL
    AND handover_desk IS NULL
    AND EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id
        AND i.type = 'found'
        AND i.status IN ('Reported', 'Potential Match')
    )
  );

DROP POLICY IF EXISTS "claims_update_staff_only" ON public.claims;
CREATE POLICY "claims_update_staff_only"
  ON public.claims FOR UPDATE
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- ---- audit_log (APPEND-ONLY — generated via trusted DB RPCs only; no direct client INSERT/UPDATE/DELETE) ----
DROP POLICY IF EXISTS "audit_select_staff_or_own_actions" ON public.audit_log;
CREATE POLICY "audit_select_staff_or_own_actions"
  ON public.audit_log FOR SELECT
  USING (public.is_staff() OR actor_id = auth.uid());

DROP POLICY IF EXISTS "audit_insert_authenticated_actor" ON public.audit_log;

-- ---- notifications ----
DROP POLICY IF EXISTS "notifications_select_owner" ON public.notifications;
CREATE POLICY "notifications_select_owner"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_owner" ON public.notifications;
CREATE POLICY "notifications_update_owner"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_self_or_staff" ON public.notifications;
DROP POLICY IF EXISTS "notifications_insert_staff_only" ON public.notifications;
CREATE POLICY "notifications_insert_staff_only"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_staff());

-- -----------------------------------------------------------------------------
-- 7. Transactional RPCs (Atomic Reporting, Trusted Audit, Two-Step Handover)
-- -----------------------------------------------------------------------------

-- 7a. Atomic Report Creation (inserts `items` + `item_internal_records` + `item_private_proofs` + `audit_log`)
CREATE OR REPLACE FUNCTION public.create_item_report(
  p_id text,
  p_type public.report_type,
  p_title text,
  p_category text,
  p_description text,
  p_color text,
  p_date date,
  p_time text,
  p_location text,
  p_location_detail text,
  p_photo_url text,
  p_private_details text,
  p_custodian_holder text,
  p_status public.item_status DEFAULT 'Reported'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_safe_status public.item_status;
  v_clean_photo text := NULLIF(trim(COALESCE(p_photo_url, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required to create a report.');
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'User profile not found.');
  END IF;

  IF v_clean_photo IS NOT NULL AND (v_clean_photo ~* '^data:' OR v_clean_photo !~* '^https?://') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid photo URL: upload images via Supabase Storage rather than Base64 data URIs.');
  END IF;

  v_safe_status := CASE
    WHEN p_status IN ('Reported', 'Potential Match') THEN p_status
    ELSE 'Reported'
  END;

  INSERT INTO public.items (
    id, type, title, category, description, color, date, time,
    location, location_detail, photo_url, status, reporter_id
  )
  VALUES (
    p_id, p_type, trim(p_title), p_category, trim(p_description),
    trim(p_color), p_date, p_time, p_location,
    COALESCE(NULLIF(trim(p_location_detail), ''), 'General Area'),
    v_clean_photo, v_safe_status, v_uid
  );

  INSERT INTO public.item_internal_records (
    item_id, reporter_id, reporter_name, custodian_holder
  )
  VALUES (
    p_id,
    v_uid,
    v_profile.name,
    COALESCE(NULLIF(trim(p_custodian_holder), ''), p_location || ' Desk')
  );

  INSERT INTO public.item_private_proofs (item_id, reporter_id, private_details)
  VALUES (p_id, v_uid, trim(p_private_details));

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_profile.name,
    v_profile.role,
    'REPORT_CREATED',
    p_id,
    format('Reported %s item %s (%s) at %s.', p_type, p_id, trim(p_title), p_location)
  );

  RETURN jsonb_build_object('ok', true, 'id', p_id);
END;
$$;

-- 7b. Audited Report Update (Reporter or Staff; never touches moderation/handover fields)
CREATE OR REPLACE FUNCTION public.update_item_report(
  p_item_id text,
  p_title text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_location_detail text DEFAULT NULL,
  p_private_details text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required to update a report.');
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'User profile not found.');
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = p_item_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Item report not found.');
  END IF;

  IF v_item.reporter_id <> v_uid AND NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only the original reporter or campus staff can edit this report.');
  END IF;

  IF v_item.status IN ('Returned', 'Closed/Withdrawn') THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Cannot edit report %s because it is already %s.', p_item_id, v_item.status));
  END IF;

  UPDATE public.items
  SET
    title = COALESCE(NULLIF(trim(p_title), ''), title),
    description = COALESCE(NULLIF(trim(p_description), ''), description),
    location_detail = COALESCE(NULLIF(trim(p_location_detail), ''), location_detail),
    updated_at = v_now
  WHERE id = p_item_id;

  IF p_private_details IS NOT NULL AND trim(p_private_details) <> '' THEN
    UPDATE public.item_private_proofs
    SET private_details = trim(p_private_details), updated_at = v_now
    WHERE item_id = p_item_id;
  END IF;

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_profile.name,
    v_profile.role,
    'REPORT_UPDATED',
    p_item_id,
    format('Updated report details for %s.', p_item_id)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 7c. Audited Report Withdrawal / Closure (clears public photo_url and returns it for Storage cleanup)
CREATE OR REPLACE FUNCTION public.withdraw_item_report(
  p_item_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_removed_photo_url text;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required to close a report.');
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'User profile not found.');
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = p_item_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Item report not found.');
  END IF;

  IF v_item.reporter_id <> v_uid AND NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only the original reporter or campus staff can close this report.');
  END IF;

  IF v_item.status = 'Returned' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'A physically returned item cannot be withdrawn.');
  END IF;

  v_removed_photo_url := v_item.photo_url;

  UPDATE public.items
  SET
    status = 'Closed/Withdrawn',
    photo_url = NULL,
    updated_at = v_now
  WHERE id = p_item_id;

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_profile.name,
    v_profile.role,
    'REPORT_WITHDRAWN',
    p_item_id,
    format('Closed/withdrew item report %s.', p_item_id)
  );

  RETURN jsonb_build_object('ok', true, 'removed_photo_url', v_removed_photo_url);
END;
$$;

-- 7d. Flag Suspicious Report (Authenticated user can flag without direct write access to internal_records)
CREATE OR REPLACE FUNCTION public.flag_item_report(
  p_item_id text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_now timestamptz := now();
  v_clean_reason text := COALESCE(NULLIF(trim(p_reason), ''), 'Flagged for custodian moderation');
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required to flag a listing.');
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'User profile not found.');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.items WHERE id = p_item_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Item report not found.');
  END IF;

  UPDATE public.item_internal_records
  SET
    suspicious_flag = jsonb_build_object(
      'flagged', true,
      'reason', v_clean_reason,
      'flaggedBy', v_profile.name,
      'flaggedAt', v_now
    ),
    updated_at = v_now
  WHERE item_id = p_item_id;

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_profile.name,
    v_profile.role,
    'REPORT_FLAGGED',
    p_item_id,
    format('Flagged report %s for moderation review: %s', p_item_id, v_clean_reason)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 7e. Clear Moderation Flag (Staff-only)
CREATE OR REPLACE FUNCTION public.clear_item_flag(
  p_item_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_staff public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only Custodians or Administrators can clear flags.');
  END IF;

  SELECT * INTO v_staff FROM public.profiles WHERE id = v_uid;

  UPDATE public.item_internal_records
  SET suspicious_flag = NULL, updated_at = now()
  WHERE item_id = p_item_id;

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_staff.name,
    v_staff.role,
    'REPORT_FLAG_CLEARED',
    p_item_id,
    format('Cleared moderation flag on report %s after custodian review.', p_item_id)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 7f. Submit Ownership Claim (Trusted RPC ensures profile identity + server audit entry)
CREATE OR REPLACE FUNCTION public.submit_ownership_claim(
  p_claim_id text,
  p_item_id text,
  p_private_evidence text,
  p_identifying_marks text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required to submit a claim.');
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'User profile not found.');
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = p_item_id FOR SHARE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Item report not found.');
  END IF;

  IF v_item.type <> 'found' OR v_item.status NOT IN ('Reported', 'Potential Match') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claims can only be submitted on active found items.');
  END IF;

  IF length(trim(COALESCE(p_private_evidence, ''))) < 3 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Private ownership proof is required.');
  END IF;

  INSERT INTO public.claims (
    id, item_id, claimant_id, claimant_name, claimant_email,
    private_evidence, identifying_marks, status, created_at, updated_at
  )
  VALUES (
    p_claim_id, p_item_id, v_uid, v_profile.name, v_profile.email,
    trim(p_private_evidence), trim(COALESCE(p_identifying_marks, '')),
    'Submitted', v_now, v_now
  );

  INSERT INTO public.notifications (id, user_id, message, link)
  VALUES (
    'NTF-' || substr(md5(gen_random_uuid()::text), 1, 8),
    v_uid,
    format('Ownership claim %s submitted for %s. Private proof sealed for custodian review.', p_claim_id, p_item_id),
    '/dashboard'
  );

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_profile.name,
    v_profile.role,
    'CLAIM_SUBMITTED',
    p_claim_id,
    format('Submitted ownership claim %s for item %s.', p_claim_id, p_item_id)
  );

  RETURN jsonb_build_object('ok', true, 'claim_id', p_claim_id);
END;
$$;

-- 7g. Mark Claim Under Verification (Staff-only, writes server audit log)
CREATE OR REPLACE FUNCTION public.mark_claim_under_verification(
  p_claim_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_staff public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only Custodians or Administrators can update verification state.');
  END IF;

  SELECT * INTO v_staff FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_claim FROM public.claims WHERE id = p_claim_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claim not found.');
  END IF;

  IF v_claim.status <> 'Submitted' THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Claim %s is already %s.', p_claim_id, v_claim.status));
  END IF;

  UPDATE public.claims
  SET status = 'Under Verification', reviewed_by = v_staff.name, updated_at = v_now
  WHERE id = p_claim_id;

  INSERT INTO public.notifications (id, user_id, message, link)
  VALUES (
    'NTF-' || substr(md5(gen_random_uuid()::text), 1, 8),
    v_claim.claimant_id,
    format('Your claim %s on %s is now Under Verification by %s.', p_claim_id, v_claim.item_id, v_staff.name),
    '/dashboard'
  );

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_staff.name,
    v_staff.role,
    'CLAIM_UNDER_VERIFICATION',
    p_claim_id,
    format('Moved claim %s to Under Verification.', p_claim_id)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 7h. Step 1 of Two-Step Handover Rule: Approve Claim & Issue Server-Authoritative 6-Digit PIN
CREATE OR REPLACE FUNCTION public.approve_claim_for_handover(
  p_claim_id text,
  p_handover_desk text,
  p_review_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_staff public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_existing_approved_id text;
  v_pin text;
  v_desk text;
  v_note text;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only Custodians or Administrators can approve handovers.');
  END IF;

  SELECT * INTO v_staff FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_claim FROM public.claims WHERE id = p_claim_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claim not found.');
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = v_claim.item_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Associated item report not found.');
  END IF;

  IF v_item.type <> 'found' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Handover approval applies only to found items.');
  END IF;

  IF v_item.status IN ('Returned', 'Closed/Withdrawn') THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Item %s is already %s and cannot accept handover approvals.', v_item.id, v_item.status));
  END IF;

  IF v_claim.status NOT IN ('Submitted', 'Under Verification') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claim is already finalized.');
  END IF;

  SELECT id INTO v_existing_approved_id
  FROM public.claims
  WHERE item_id = v_claim.item_id
    AND status = 'Approved for Handover'
    AND id <> p_claim_id
  LIMIT 1;

  IF v_existing_approved_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('Another claim (%s) is already Approved for Handover on item %s. Reject or complete it first.', v_existing_approved_id, v_claim.item_id)
    );
  END IF;

  v_pin := (100000 + (abs(('x' || substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 8))::bit(32)::int) % 900000))::text;
  v_desk := COALESCE(NULLIF(trim(p_handover_desk), ''), 'Main Gate Security Office');
  v_note := COALESCE(NULLIF(trim(p_review_note), ''), 'Ownership evidence verified.');

  UPDATE public.claims
  SET
    status = 'Approved for Handover',
    reviewed_by = v_staff.name,
    review_note = v_note,
    handover_pin = v_pin,
    handover_desk = v_desk,
    updated_at = v_now
  WHERE id = p_claim_id;

  INSERT INTO public.item_internal_records (
    item_id, reporter_id, reporter_name, custodian_holder, handover_record, updated_at
  )
  VALUES (
    v_item.id,
    v_item.reporter_id,
    v_staff.name,
    v_desk,
    jsonb_build_object(
      'approvedClaimId', p_claim_id,
      'approvedBy', v_staff.name,
      'approvedAt', v_now,
      'handoverDesk', v_desk
    ),
    v_now
  )
  ON CONFLICT (item_id) DO UPDATE
  SET
    handover_record = jsonb_build_object(
      'approvedClaimId', p_claim_id,
      'approvedBy', v_staff.name,
      'approvedAt', v_now,
      'handoverDesk', v_desk
    ),
    updated_at = v_now;

  UPDATE public.items
  SET updated_at = v_now
  WHERE id = v_item.id;

  INSERT INTO public.notifications (id, user_id, message, link)
  VALUES (
    'NTF-' || substr(md5(gen_random_uuid()::text), 1, 8),
    v_claim.claimant_id,
    format('Claim %s is Approved for Handover at %s. Present handover PIN %s at physical collection.', p_claim_id, v_desk, v_pin),
    '/dashboard'
  );

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_staff.name,
    v_staff.role,
    'CLAIM_APPROVED_FOR_HANDOVER',
    p_claim_id,
    format('Approved claim %s for handover at %s. Item %s remains open until physical collection is confirmed.', p_claim_id, v_desk, v_claim.item_id)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'pin', v_pin,
    'claim_id', p_claim_id,
    'item_id', v_claim.item_id,
    'handover_desk', v_desk
  );
END;
$$;

-- 7i. Step 2 of Two-Step Handover Rule: Verify PIN & Confirm Physical Return
CREATE OR REPLACE FUNCTION public.confirm_physical_handover(
  p_claim_id text,
  p_entered_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_staff public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_internal public.item_internal_records%ROWTYPE;
  v_competing record;
  v_now timestamptz := now();
  v_desk text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Unauthorized: custodian or admin role required.');
  END IF;

  SELECT * INTO v_staff FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_claim FROM public.claims WHERE id = p_claim_id FOR UPDATE;

  IF NOT FOUND OR v_claim.status <> 'Approved for Handover' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claim must be Approved for Handover first.');
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = v_claim.item_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Associated item report not found.');
  END IF;

  IF v_item.status = 'Returned' THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Item %s has already been physically returned.', v_item.id));
  END IF;

  IF v_item.status = 'Closed/Withdrawn' THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Item %s is closed/withdrawn and cannot be handed over.', v_item.id));
  END IF;

  SELECT * INTO v_internal
  FROM public.item_internal_records
  WHERE item_id = v_claim.item_id
  FOR UPDATE;

  IF NOT FOUND
    OR (v_internal.handover_record ->> 'approvedClaimId') IS DISTINCT FROM p_claim_id
  THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This claim is no longer the item''s active approved handover claim.');
  END IF;

  IF length(COALESCE(v_claim.handover_pin, '')) <> 6
    OR trim(COALESCE(p_entered_pin, '')) <> v_claim.handover_pin
  THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Handover PIN does not match. Physical collection not confirmed.');
  END IF;

  v_desk := COALESCE(
    v_internal.handover_record ->> 'handoverDesk',
    v_claim.handover_desk,
    'Main Gate Security Office'
  );

  PERFORM set_config('app.handover_rpc', 'confirmed', true);

  UPDATE public.items
  SET
    status = 'Returned',
    updated_at = v_now
  WHERE id = v_claim.item_id;

  UPDATE public.item_internal_records
  SET
    custodian_holder = 'Returned to Owner',
    handover_record = jsonb_build_object(
      'approvedClaimId', p_claim_id,
      'approvedBy', COALESCE(v_internal.handover_record ->> 'approvedBy', v_staff.name),
      'approvedAt', COALESCE(v_internal.handover_record ->> 'approvedAt', v_now::text),
      'handoverDesk', v_desk,
      'returnedConfirmedBy', v_staff.name,
      'returnedAt', v_now
    ),
    updated_at = v_now
  WHERE item_id = v_claim.item_id;

  FOR v_competing IN
    SELECT id, claimant_id
    FROM public.claims
    WHERE item_id = v_claim.item_id
      AND id <> p_claim_id
      AND status IN ('Submitted', 'Under Verification', 'Approved for Handover')
    FOR UPDATE
  LOOP
    UPDATE public.claims
    SET
      status = 'Rejected',
      handover_pin = NULL,
      reviewed_by = v_staff.name,
      review_note = 'Closed automatically: item was physically returned to the verified owner.',
      updated_at = v_now
    WHERE id = v_competing.id;

    INSERT INTO public.notifications (id, user_id, message, link)
    VALUES (
      'NTF-' || substr(md5(gen_random_uuid()::text), 1, 8),
      v_competing.claimant_id,
      format('Claim %s on %s was closed because the item was physically returned to its verified owner.', v_competing.id, v_claim.item_id),
      '/dashboard'
    );
  END LOOP;

  INSERT INTO public.notifications (id, user_id, message, link)
  VALUES (
    'NTF-' || substr(md5(gen_random_uuid()::text), 1, 8),
    v_claim.claimant_id,
    format('Physical handover confirmed for %s. Status is now officially Returned.', v_claim.item_id),
    '/item/' || v_claim.item_id
  );

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_staff.name,
    v_staff.role,
    'PHYSICAL_HANDOVER_CONFIRMED',
    v_claim.item_id,
    format('Confirmed physical collection of %s via PIN for claim %s. Status updated to Returned.', v_claim.item_id, p_claim_id)
  );

  RETURN jsonb_build_object('ok', true, 'item_id', v_claim.item_id, 'claim_id', p_claim_id);
END;
$$;

-- 7j. Reject Claim (keeps item report open for independent valid claims)
CREATE OR REPLACE FUNCTION public.reject_claim(
  p_claim_id text,
  p_review_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_staff public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_note text;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only Custodians or Administrators can reject claims.');
  END IF;

  SELECT * INTO v_staff FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_claim FROM public.claims WHERE id = p_claim_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claim not found.');
  END IF;

  v_note := COALESCE(
    NULLIF(trim(p_review_note), ''),
    'Provided details did not match sealed ownership evidence.'
  );

  UPDATE public.claims
  SET
    status = 'Rejected',
    handover_pin = NULL,
    reviewed_by = v_staff.name,
    review_note = v_note,
    updated_at = v_now
  WHERE id = p_claim_id;

  UPDATE public.item_internal_records
  SET handover_record = NULL, updated_at = v_now
  WHERE item_id = v_claim.item_id
    AND (handover_record ->> 'approvedClaimId') = p_claim_id
    AND (handover_record ->> 'returnedAt') IS NULL;

  INSERT INTO public.notifications (id, user_id, message, link)
  VALUES (
    'NTF-' || substr(md5(gen_random_uuid()::text), 1, 8),
    v_claim.claimant_id,
    format('Claim %s was not verified. Item report %s remains open for valid claims.', p_claim_id, v_claim.item_id),
    '/dashboard'
  );

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_staff.name,
    v_staff.role,
    'CLAIM_REJECTED',
    p_claim_id,
    format('Rejected claim %s. Item %s remains open.', p_claim_id, v_claim.item_id)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 7k. Controlled Role Assignment (Admin-only, blocks self-modification)
CREATE OR REPLACE FUNCTION public.assign_user_role(
  p_target_user_id uuid,
  p_new_role public.user_role
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_admin public.profiles%ROWTYPE;
  v_target public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only Campus Administrators can assign roles.');
  END IF;

  IF p_target_user_id = v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Administrators cannot self-modify their own role.');
  END IF;

  SELECT * INTO v_admin FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_target FROM public.profiles WHERE id = p_target_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Target user not found.');
  END IF;

  UPDATE public.profiles
  SET role = p_new_role, updated_at = now()
  WHERE id = p_target_user_id;

  INSERT INTO public.audit_log (id, actor_id, actor_name, actor_role, action, target_id, summary)
  VALUES (
    'AUD-' || substr(md5(gen_random_uuid()::text), 1, 6),
    v_uid,
    v_admin.name,
    v_admin.role,
    'ROLE_ASSIGNED',
    p_target_user_id::text,
    format('Assigned role ''%s'' to %s (%s).', p_new_role, v_target.name, v_target.email)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Restrict execute permissions strictly to authenticated sessions
REVOKE ALL ON FUNCTION public.create_item_report(text, public.report_type, text, text, text, text, date, text, text, text, text, text, text, public.item_status) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_item_report(text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.withdraw_item_report(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.flag_item_report(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.clear_item_flag(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_ownership_claim(text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mark_claim_under_verification(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_claim_for_handover(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.confirm_physical_handover(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_claim(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_user_role(uuid, public.user_role) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_item_report(text, public.report_type, text, text, text, text, date, text, text, text, text, text, text, public.item_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_item_report(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_item_report(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.flag_item_report(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_item_flag(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_ownership_claim(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_claim_under_verification(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_claim_for_handover(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_physical_handover(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_claim(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid, public.user_role) TO authenticated;

-- -----------------------------------------------------------------------------
-- 8. Supabase Storage Bucket & Policies (Public Safe Previews ONLY)
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-photos',
  'item-photos',
  true,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 3145728,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "item_photos_public_read" ON storage.objects;
CREATE POLICY "item_photos_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'item-photos');

DROP POLICY IF EXISTS "item_photos_authenticated_upload_own_folder" ON storage.objects;
CREATE POLICY "item_photos_authenticated_upload_own_folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'item-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "item_photos_owner_or_staff_delete" ON storage.objects;
CREATE POLICY "item_photos_owner_or_staff_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'item-photos'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_staff()
    )
  );

-- -----------------------------------------------------------------------------
-- 9. Supabase Realtime Publication
-- -----------------------------------------------------------------------------
-- `public_item_events` broadcasts safe zero-PII item changes to ALL sessions
-- (including unrelated students & guests). `claims`, `audit_log`, and
-- `notifications` remain RLS-filtered per authenticated user/staff.
-- `items`, `item_private_proofs`, and `item_internal_records` are NOT broadcast.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime DROP TABLE public.items;
    EXCEPTION WHEN undefined_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.public_item_events;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.claims;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.audit_log;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- Bootstrap Note (run manually in Supabase SQL Editor after your first signup):
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'your.email@rnsit.ac.in';
-- -----------------------------------------------------------------------------
