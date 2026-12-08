-- =============================================================================
-- FOUND — RNS Institute of Technology (RNSIT), Bengaluru
-- Supabase PostgreSQL Schema, Strict Row-Level Security (RLS) & Two-Step Handover RPCs
-- =============================================================================
-- Security guarantees enforced at the database layer (PRODUCT.md):
--   1. Public Privacy Separation: `private_details` lives in `item_private_proofs`
--      (NOT in `items`), so public directory queries and Realtime broadcasts can
--      never leak sealed ownership clues.
--   2. Sealed Claim Evidence: `claims.private_evidence` and `claims.handover_pin`
--      are readable ONLY by the claimant and authorized custodians/admins.
--   3. Two-Step Handover Rule: `Approved for Handover` NEVER marks an item as
--      `Returned`. A BEFORE UPDATE trigger blocks direct status='Returned'
--      mutations unless executed inside `confirm_physical_handover()` with a
--      verified 6-digit handover PIN.
--   4. Controlled Role Governance: New auth signups default to `student`; users
--      cannot self-escalate roles; only admins can assign custodian/admin roles.
--   5. Append-Only Audit Trail: `audit_log` has no UPDATE/DELETE RLS policies.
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

-- 2a. Campus Profiles (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  usn_or_dept text NOT NULL DEFAULT 'RNSIT Campus Member',
  role public.user_role NOT NULL DEFAULT 'student',
  verified_email boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2b. Public Item Reports (NO private_details column here — safe for public read)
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
  photo_url text,
  status public.item_status NOT NULL DEFAULT 'Reported',
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reporter_name text NOT NULL,
  custodian_holder text NOT NULL DEFAULT 'Main Gate Security Office',
  suspicious_flag jsonb,
  handover_record jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2c. Sealed Private Ownership Proofs (isolated table for strict column-level privacy)
CREATE TABLE IF NOT EXISTS public.item_private_proofs (
  item_id text PRIMARY KEY REFERENCES public.items(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  private_details text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2d. Ownership Claims (private_evidence + handover_pin protected via strict RLS)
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

-- 2e. Immutable Audit Trail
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

-- 2f. User Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  link text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_items_type_status ON public.items (type, status);
CREATE INDEX IF NOT EXISTS idx_items_location ON public.items (location);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items (category);
CREATE INDEX IF NOT EXISTS idx_items_reporter ON public.items (reporter_id);
CREATE INDEX IF NOT EXISTS idx_claims_item ON public.claims (item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant ON public.claims (claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON public.claims (status);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.audit_log (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_target ON public.audit_log (target_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Security Helper Functions & Triggers
-- -----------------------------------------------------------------------------

-- Lookup current authenticated user's role safely without RLS recursion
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

-- Auto-update `updated_at` timestamps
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

DROP TRIGGER IF EXISTS trg_proofs_updated_at ON public.item_private_proofs;
CREATE TRIGGER trg_proofs_updated_at
  BEFORE UPDATE ON public.item_private_proofs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_claims_updated_at ON public.claims;
CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Auto-provision profile on Supabase Auth signup (ALWAYS defaults to 'student')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(COALESCE(NEW.email, ''));
  v_name text := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1),
    'RNSIT Member'
  );
  v_usn text := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'usn_or_dept'), ''),
    'RNSIT Campus Member'
  );
BEGIN
  INSERT INTO public.profiles (id, name, email, usn_or_dept, role, verified_email)
  VALUES (
    NEW.id,
    v_name,
    v_email,
    v_usn,
    'student',
    v_email LIKE '%@rnsit.ac.in'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enforce Handover Rule at the database trigger layer:
-- No direct UPDATE may transition an item to `Returned`; it MUST go through
-- `confirm_physical_handover()` after PIN verification.
CREATE OR REPLACE FUNCTION public.enforce_handover_rule()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'Returned' AND OLD.status IS DISTINCT FROM 'Returned' THEN
    IF current_setting('app.handover_rpc', true) IS DISTINCT FROM 'confirmed' THEN
      RAISE EXCEPTION 'Handover Rule violation: items can only become Returned via confirm_physical_handover() after PIN confirmation.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_handover_rule ON public.items;
CREATE TRIGGER trg_enforce_handover_rule
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_handover_rule();

-- -----------------------------------------------------------------------------
-- 5. Row-Level Security (RLS) Policies
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_private_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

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

-- ---- items (public-safe fields only; private_details is isolated in item_private_proofs) ----
DROP POLICY IF EXISTS "items_public_read" ON public.items;
CREATE POLICY "items_public_read"
  ON public.items FOR SELECT
  USING (true);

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
    (auth.uid() = reporter_id AND status <> 'Returned')
    OR public.is_staff()
  )
  WITH CHECK (
    (
      auth.uid() = reporter_id
      AND status IN ('Reported', 'Potential Match', 'Closed/Withdrawn')
    )
    OR public.is_staff()
  );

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
  USING (auth.uid() = reporter_id OR public.is_staff())
  WITH CHECK (auth.uid() = reporter_id OR public.is_staff());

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
  );

DROP POLICY IF EXISTS "claims_update_staff_only" ON public.claims;
CREATE POLICY "claims_update_staff_only"
  ON public.claims FOR UPDATE
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- ---- audit_log (APPEND-ONLY — no UPDATE or DELETE policies exist) ----
DROP POLICY IF EXISTS "audit_select_staff_or_own_actions" ON public.audit_log;
CREATE POLICY "audit_select_staff_or_own_actions"
  ON public.audit_log FOR SELECT
  USING (public.is_staff() OR actor_id = auth.uid());

DROP POLICY IF EXISTS "audit_insert_authenticated_actor" ON public.audit_log;
CREATE POLICY "audit_insert_authenticated_actor"
  ON public.audit_log FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND actor_id = auth.uid());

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
CREATE POLICY "notifications_insert_self_or_staff"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_staff());

-- -----------------------------------------------------------------------------
-- 6. Transactional RPCs (Two-Step Handover Rule + Atomic Reporting + Governance)
-- -----------------------------------------------------------------------------

-- 6a. Atomic Report Creation (inserts public `items` + sealed `item_private_proofs` + `audit_log`)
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
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a report.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found.';
  END IF;

  v_safe_status := CASE
    WHEN p_status IN ('Reported', 'Potential Match') THEN p_status
    ELSE 'Reported'
  END;

  INSERT INTO public.items (
    id, type, title, category, description, color, date, time,
    location, location_detail, photo_url, status,
    reporter_id, reporter_name, custodian_holder
  )
  VALUES (
    p_id, p_type, trim(p_title), p_category, trim(p_description),
    trim(p_color), p_date, p_time, p_location,
    COALESCE(NULLIF(trim(p_location_detail), ''), 'General Area'),
    p_photo_url, v_safe_status, v_uid, v_profile.name,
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

-- 6b. Step 1 of Two-Step Handover Rule: Approve Claim & Issue 6-Digit PIN
--     NOTE: Does NOT transition `items.status` to `Returned`.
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

  IF v_claim.status NOT IN ('Submitted', 'Under Verification') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Claim is already finalized.');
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

  -- Record approval metadata on item WITHOUT setting status = 'Returned'
  UPDATE public.items
  SET
    handover_record = jsonb_build_object(
      'approvedClaimId', p_claim_id,
      'approvedBy', v_staff.name,
      'approvedAt', v_now,
      'handoverDesk', v_desk
    ),
    updated_at = v_now
  WHERE id = v_claim.item_id;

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

  RETURN jsonb_build_object('ok', true, 'pin', v_pin, 'claim_id', p_claim_id, 'item_id', v_claim.item_id);
END;
$$;

-- 6c. Step 2 of Two-Step Handover Rule: Verify PIN & Confirm Physical Return
--     ONLY this RPC can set `items.status = 'Returned'`.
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

  IF trim(COALESCE(p_entered_pin, '')) <> COALESCE(v_claim.handover_pin, '') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Handover PIN does not match. Physical collection not confirmed.');
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = v_claim.item_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Associated item report not found.');
  END IF;

  v_desk := COALESCE(
    v_item.handover_record ->> 'handoverDesk',
    v_claim.handover_desk,
    'Main Gate Security Office'
  );

  -- Authorize the trigger strictly for this transaction
  PERFORM set_config('app.handover_rpc', 'confirmed', true);

  UPDATE public.items
  SET
    status = 'Returned',
    custodian_holder = 'Returned to Owner',
    handover_record = jsonb_build_object(
      'approvedClaimId', p_claim_id,
      'approvedBy', COALESCE(v_item.handover_record ->> 'approvedBy', v_staff.name),
      'approvedAt', COALESCE(v_item.handover_record ->> 'approvedAt', v_now::text),
      'handoverDesk', v_desk,
      'returnedConfirmedBy', v_staff.name,
      'returnedAt', v_now
    ),
    updated_at = v_now
  WHERE id = v_claim.item_id;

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

  RETURN jsonb_build_object('ok', true, 'item_id', v_claim.item_id);
END;
$$;

-- 6d. Reject Claim (keeps item report open for independent valid claims)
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
    reviewed_by = v_staff.name,
    review_note = v_note,
    updated_at = now()
  WHERE id = p_claim_id;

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

-- 6e. Controlled Role Assignment (Admin-only, blocks self-modification)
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

-- Restrict execute permissions to authenticated sessions
REVOKE ALL ON FUNCTION public.create_item_report(text, public.report_type, text, text, text, text, date, text, text, text, text, text, text, public.item_status) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_claim_for_handover(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.confirm_physical_handover(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_claim(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_user_role(uuid, public.user_role) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_item_report(text, public.report_type, text, text, text, text, date, text, text, text, text, text, text, public.item_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_claim_for_handover(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_physical_handover(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_claim(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid, public.user_role) TO authenticated;

-- -----------------------------------------------------------------------------
-- 7. Supabase Realtime Publication
-- -----------------------------------------------------------------------------
-- Note: `item_private_proofs` is intentionally EXCLUDED from Realtime broadcasts
-- so sealed ownership clues never travel over public WebSocket streams.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.items;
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
