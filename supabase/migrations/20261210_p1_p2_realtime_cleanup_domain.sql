-- =============================================================================
-- Migration: 20261210_p1_p2_realtime_cleanup_domain.sql
-- Purpose: Apply P1 & P2 audit refinements to an existing FOUND Supabase project:
--   1. Add zero-PII `public.public_item_events` table + trigger + Realtime
--      publication so unrelated students and guests receive live cross-device
--      listing updates without relaxing RLS on `public.items`.
--   2. Enforce `@rnsit.ac.in` institutional email domain in `profiles` and
--      `handle_new_user()`.
--   3. Clear `photo_url` on `withdraw_item_report()` and return `removed_photo_url`
--      so withdrawn listings do not leave stale public photos in Storage.
-- Safe to run multiple times (idempotent).
-- =============================================================================

BEGIN;

-- 1. Zero-PII public event feed for cross-device Realtime updates
CREATE TABLE IF NOT EXISTS public.public_item_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('INSERT', 'UPDATE', 'DELETE')),
  status public.item_status NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_public_events_created
  ON public.public_item_events (created_at DESC);

ALTER TABLE public.public_item_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.public_item_events FROM PUBLIC;
GRANT SELECT ON public.public_item_events TO anon, authenticated;

DROP POLICY IF EXISTS "public_item_events_read_all" ON public.public_item_events;
CREATE POLICY "public_item_events_read_all"
  ON public.public_item_events FOR SELECT
  USING (true);

-- 2. Institutional @rnsit.ac.in domain constraint on profiles (NOT VALID preserves any pre-existing test rows while enforcing for all new/updated rows)
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_institutional_email_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_institutional_email_check
  CHECK (lower(email) LIKE '%@rnsit.ac.in') NOT VALID;

-- 3. Switch Realtime publication from restricted `items` to zero-PII `public_item_events`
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
  END IF;
END $$;

COMMIT;

-- Also re-run Sections 5 and 7 of supabase/schema.sql to install:
--   - public.emit_public_item_event() + trg_emit_public_item_event
--   - public.handle_new_user() (with @rnsit.ac.in enforcement)
--   - public.withdraw_item_report() (returns removed_photo_url & clears photo_url)
