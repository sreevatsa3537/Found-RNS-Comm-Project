import { supabase } from "@/lib/supabase";

export const ITEM_PHOTOS_BUCKET = "item-photos";
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024; // 3 MB

export const ALLOWED_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface PhotoValidationInput {
  name: string;
  type: string;
  size: number;
}

export function isDataUri(value: string | undefined | null): boolean {
  if (!value) return false;
  return /^\s*data:/i.test(value);
}

export function validateItemPhotoFile(
  file: PhotoValidationInput
): { ok: true; extension: string } | { ok: false; error: string } {
  const mime = (file.type || "").toLowerCase();
  if (
    !ALLOWED_PHOTO_MIME_TYPES.includes(
      mime as (typeof ALLOWED_PHOTO_MIME_TYPES)[number]
    )
  ) {
    return {
      ok: false,
      error:
        "Unsupported image format. Please upload a JPEG, PNG, or WebP photo (SVG and documents are not allowed).",
    };
  }

  if (file.size <= 0) {
    return { ok: false, error: "Selected image file is empty." };
  }

  if (file.size > MAX_PHOTO_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `Image is too large (${sizeMb} MB). Maximum allowed size is 3 MB.`,
    };
  }

  return { ok: true, extension: MIME_TO_EXT[mime] ?? "jpg" };
}

/**
 * Extracts the bucket-relative object path from a Supabase Storage public URL
 * for `item-photos` so orphaned or withdrawn photos can be deleted cleanly.
 */
export function extractStorageObjectPath(
  publicUrl: string | undefined | null
): string | null {
  if (!publicUrl || isDataUri(publicUrl)) return null;
  const marker = `/storage/v1/object/public/${ITEM_PHOTOS_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split(/[?#]/)[0];
  if (!rawPath) return null;
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

/**
 * Uploads a validated public preview photo to Supabase Storage under
 * `${userId}/${itemId}-${timestamp}.${ext}`.
 * Returns `objectPath` alongside `publicUrl` so failed report RPCs can clean up.
 */
export async function uploadPublicItemPhoto(params: {
  file: File;
  userId: string;
  itemId: string;
}): Promise<
  | { ok: true; publicUrl: string; objectPath: string }
  | { ok: false; error: string }
> {
  const validation = validateItemPhotoFile(params.file);
  if (!validation.ok) return validation;

  const client = supabase;
  if (!client) {
    return {
      ok: false,
      error: "Supabase Storage is not configured in this environment.",
    };
  }

  const safeItemId = params.itemId.replace(/[^a-zA-Z0-9_-]/g, "");
  const objectPath = `${params.userId}/${safeItemId}-${Date.now()}.${validation.extension}`;

  const { error: uploadError } = await client.storage
    .from(ITEM_PHOTOS_BUCKET)
    .upload(objectPath, params.file, {
      contentType: params.file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error: `Photo upload failed: ${uploadError.message}. Confirm the 'item-photos' bucket exists in Supabase Storage.`,
    };
  }

  const { data } = client.storage
    .from(ITEM_PHOTOS_BUCKET)
    .getPublicUrl(objectPath);

  if (!data?.publicUrl || isDataUri(data.publicUrl)) {
    await deletePublicItemPhoto(objectPath);
    return {
      ok: false,
      error: "Storage upload succeeded but did not return a valid public URL.",
    };
  }

  return { ok: true, publicUrl: data.publicUrl, objectPath };
}

/**
 * Removes an object from the `item-photos` bucket (used on failed report RPC
 * rollback or when a report is closed/withdrawn).
 */
export async function deletePublicItemPhoto(
  objectPath: string | null | undefined
): Promise<{ ok: boolean; error?: string }> {
  if (!objectPath) return { ok: true };
  const client = supabase;
  if (!client) return { ok: true };

  const { error } = await client.storage
    .from(ITEM_PHOTOS_BUCKET)
    .remove([objectPath]);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
