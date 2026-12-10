-- =============================================================================
-- Migration: 20261210_phase3_phase4_audit_storage.sql
-- Purpose: Upgrade an existing FOUND Supabase project to Phase 3 (trusted audit
--          RPCs for report edits, withdrawals, and claim verification) and
--          Phase 4 (Supabase Storage `item-photos` bucket + Base64 rejection).
-- Safe to run multiple times (idempotent).
-- =============================================================================

BEGIN;

-- 1. Reject Base64 data URIs in items.photo_url going forward
UPDATE public.items
SET photo_url = NULL
WHERE photo_url ~* '^data:';

ALTER TABLE public.items
  DROP CONSTRAINT IF EXISTS items_photo_url_no_base64_check;

ALTER TABLE public.items
  ADD CONSTRAINT items_photo_url_no_base64_check CHECK (
    photo_url IS NULL
    OR (photo_url ~* '^https?://' AND photo_url !~* '^data:')
  );

-- 2. Provision `item-photos` Storage bucket with 3 MB limit & strict MIME allowlist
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

COMMIT;

-- Also run Section 7 of supabase/schema.sql to install/update:
--   - public.update_item_report(...)
--   - public.withdraw_item_report(...)
--   - public.mark_claim_under_verification(...)
--   - public.create_item_report(...) (with Base64 photo_url guard)
