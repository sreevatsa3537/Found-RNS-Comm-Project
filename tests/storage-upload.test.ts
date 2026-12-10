import { describe, expect, it } from "vitest";
import {
  extractStorageObjectPath,
  isDataUri,
  MAX_PHOTO_BYTES,
  validateItemPhotoFile,
} from "@/lib/storage";

describe("Phase 4 — Photo Upload Validation, Cleanup Path Extraction & Base64 Guard", () => {
  it("accepts valid JPEG, PNG, and WebP photos within 3 MB", () => {
    expect(
      validateItemPhotoFile({
        name: "earbuds.jpg",
        type: "image/jpeg",
        size: 420_000,
      })
    ).toEqual({ ok: true, extension: "jpg" });

    expect(
      validateItemPhotoFile({
        name: "bottle.png",
        type: "image/png",
        size: 1_200_000,
      })
    ).toEqual({ ok: true, extension: "png" });

    expect(
      validateItemPhotoFile({
        name: "notebook.webp",
        type: "image/webp",
        size: MAX_PHOTO_BYTES,
      })
    ).toEqual({ ok: true, extension: "webp" });
  });

  it("rejects SVG, PDF, HTML, and non-image uploads to prevent XSS and abuse", () => {
    const svgRes = validateItemPhotoFile({
      name: "xss.svg",
      type: "image/svg+xml",
      size: 2048,
    });
    expect(svgRes.ok).toBe(false);

    const pdfRes = validateItemPhotoFile({
      name: "receipt.pdf",
      type: "application/pdf",
      size: 40_000,
    });
    expect(pdfRes.ok).toBe(false);
  });

  it("rejects empty files and files exceeding 3 MB", () => {
    expect(
      validateItemPhotoFile({ name: "empty.png", type: "image/png", size: 0 })
        .ok
    ).toBe(false);

    const largeRes = validateItemPhotoFile({
      name: "huge.jpg",
      type: "image/jpeg",
      size: MAX_PHOTO_BYTES + 1,
    });
    expect(largeRes.ok).toBe(false);
    if (!largeRes.ok) {
      expect(largeRes.error).toContain("3 MB");
    }
  });

  it("detects Base64 data URIs so they are never written to PostgreSQL", () => {
    expect(isDataUri("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isDataUri("  DATA:image/jpeg;base64,abc")).toBe(true);
    expect(
      isDataUri(
        "https://xyz.supabase.co/storage/v1/object/public/item-photos/u1/FND-1.jpg"
      )
    ).toBe(false);
    expect(isDataUri(undefined)).toBe(false);
  });

  it("extracts bucket-relative object path from Supabase Storage public URLs for cleanup", () => {
    expect(
      extractStorageObjectPath(
        "https://abc.supabase.co/storage/v1/object/public/item-photos/uid-123/FND-2041-1733800000.jpg?t=1"
      )
    ).toBe("uid-123/FND-2041-1733800000.jpg");

    expect(extractStorageObjectPath("https://example.com/other.jpg")).toBeNull();
    expect(extractStorageObjectPath("data:image/png;base64,abc")).toBeNull();
    expect(extractStorageObjectPath(null)).toBeNull();
  });
});
