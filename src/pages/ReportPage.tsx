import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ImagePlus,
  Lock,
  Printer,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useFound } from "@/context/FoundContext";
import {
  computePotentialMatches,
  detectPotentialDuplicates,
} from "@/lib/matching";
import { validateItemPhotoFile } from "@/lib/storage";
import {
  CAMPUS_ZONES,
  ITEM_CATEGORIES,
  type CampusZone,
  type ItemCategory,
  type ItemReport,
  type ReportType,
} from "@/types/found";

export default function ReportPage() {
  const [searchParams] = useSearchParams();
  const {
    createReport,
    items,
    isSupabaseEnabled,
    isSupabaseAuthenticated,
  } = useFound();

  const initialType: ReportType =
    searchParams.get("type") === "lost" ? "lost" : "found";
  const initialZoneParam = searchParams.get("zone") as CampusZone | null;
  const initialZone: CampusZone =
    initialZoneParam && CAMPUS_ZONES.includes(initialZoneParam)
      ? initialZoneParam
      : "Central Library";
  const initialTag = searchParams.get("tag") || "";

  const [type, setType] = useState<ReportType>(initialType);
  const [title, setTitle] = useState(initialTag);
  const [category, setCategory] = useState<ItemCategory>("Electronics");
  const [color, setColor] = useState("Black");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<CampusZone>(initialZone);
  const [locationDetail, setLocationDetail] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("10:30");
  const [privateDetails, setPrivateDetails] = useState("");
  const [custodianHolder, setCustodianHolder] = useState(
    "Main Gate Security Office"
  );

  // Phase 4: Validated File upload (never Base64 in PostgreSQL)
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoPrivacyConfirmed, setPhotoPrivacyConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<ItemReport | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  // PRODUCT.md Phase 2: Live Duplicate Report Detection
  const duplicateAlerts = useMemo(
    () =>
      detectPotentialDuplicates(
        { type, title, category, description, color, location, date },
        items
      ),
    [type, title, category, description, color, location, date, items]
  );

  const clearSelectedPhoto = () => {
    if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setPhotoError(null);
    setPhotoPrivacyConfirmed(false);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPhotoError(null);
    setPhotoPrivacyConfirmed(false);

    if (!file) {
      clearSelectedPhoto();
      return;
    }

    const validation = validateItemPhotoFile(file);
    if (!validation.ok) {
      clearSelectedPhoto();
      setPhotoError(validation.error);
      e.target.value = "";
      return;
    }

    if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (isSupabaseEnabled && !isSupabaseAuthenticated) {
      setSubmitError(
        "Please sign in with your @rnsit.ac.in account on the Dashboard before submitting a report."
      );
      return;
    }

    if (photoFile && !photoPrivacyConfirmed) {
      setSubmitError(
        "Please confirm that your public preview photo does not expose USN, phone numbers, serial numbers, or private ID details."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await createReport({
        type,
        title,
        category,
        color,
        description,
        location,
        locationDetail: locationDetail || "General Area",
        date,
        time,
        privateDetails,
        photoFile,
        custodianHolder:
          type === "found" ? custodianHolder : "Owner Seeking Item",
      });

      if (!res.ok || !res.item) {
        setSubmitError(
          res.error ?? "Could not submit your report. Please try again."
        );
        return;
      }

      setSubmitted(res.item);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const matches = computePotentialMatches(submitted, items);
    const passportUrl = `${window.location.origin}/item/${submitted.id}`;

    return (
      <div className="min-h-screen forest-ledger-bg py-10 sm:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="print-card cream-paper-surface rounded-2xl border border-[#E5DCC9] p-5 text-[#142620] shadow-2xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="forest">{submitted.id}</Badge>
              <span className="flex items-center gap-1.5 font-mono-code text-xs text-[#27463C]">
                <CheckCircle2 className="size-4 text-[#D66B4F]" />
                Logged &amp; Audited
              </span>
            </div>

            <h1 className="mt-4 font-editorial text-3xl font-semibold sm:text-4xl">
              Report Recorded.
            </h1>
            <p className="mt-2 text-sm text-[#27463C]">
              Your {submitted.type} report for{" "}
              <span className="font-semibold">{submitted.title}</span> is now
              live on the campus ledger. Private ownership proof remains sealed.
            </p>

            <div className="mt-6 flex flex-col items-center gap-5 rounded-xl border border-[#142620]/15 bg-[#FAF7F0] p-5 text-center sm:flex-row sm:p-6 sm:text-left">
              <QRCodeSVG
                value={passportUrl}
                size={116}
                bgColor="#FAF7F0"
                fgColor="#142620"
              />
              <div className="space-y-1 text-xs text-[#27463C]">
                <p className="font-mono-code text-[11px] uppercase tracking-wider text-[#B8543A]">
                  Campus Item Passport QR
                </p>
                <p>
                  <strong>Zone:</strong> {submitted.location} (
                  {submitted.locationDetail})
                </p>
                <p>
                  <strong>Status:</strong> {submitted.status}
                </p>
                <p>
                  <strong>Custodian / Holder:</strong>{" "}
                  {submitted.custodianHolder}
                </p>
                <p className="font-mono-code text-[10px] text-[#27463C]/80">
                  Scan to open /item/{submitted.id}
                </p>
              </div>
            </div>

            {matches.length > 0 && (
              <div className="no-print mt-6 rounded-xl border border-[#D66B4F]/40 bg-[#142620] p-4 text-[#F3EDE0] sm:p-5">
                <p className="flex items-center gap-1.5 font-mono-code text-xs uppercase tracking-wider text-[#E78368]">
                  <Sparkles className="size-3.5 shrink-0" />
                  {matches.length} Potential Match Suggestion(s) Found
                </p>
                <p className="mt-1 text-xs text-[#B4BFB0]">
                  Rule-based matches are suggestions only—ownership must be
                  verified through the claim desk.
                </p>
                <div className="mt-3 space-y-2">
                  {matches.slice(0, 2).map((m) => (
                    <Link
                      key={m.candidate.id}
                      to={`/item/${m.candidate.id}`}
                      className="block rounded-lg border border-[#F3EDE0]/14 bg-[#1A3028] p-3 text-xs transition-colors hover:border-[#E78368]/60"
                    >
                      <div className="flex justify-between gap-2 font-medium">
                        <span>
                          {m.candidate.id} · {m.candidate.title}
                        </span>
                        <span className="shrink-0 font-mono-code text-[#E78368]">
                          {m.confidence}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#9AA896]">
                        {m.reasons.join(" · ")}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="no-print mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link to={`/item/${submitted.id}`} className="w-full sm:w-auto">
                <Button variant="forest" className="w-full sm:w-auto">
                  Open Item Passport
                  <ArrowUpRight className="size-4" />
                </Button>
              </Link>
              <Button
                variant="outlineDark"
                className="w-full sm:w-auto"
                onClick={() => window.print()}
              >
                <Printer className="size-4" />
                Print Receipt
              </Button>
              <Button
                variant="outlineDark"
                className="w-full sm:w-auto"
                onClick={() => {
                  setSubmitted(null);
                  setTitle("");
                  setDescription("");
                  setPrivateDetails("");
                  clearSelectedPhoto();
                  setSubmitError(null);
                }}
              >
                File Another Report
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen forest-ledger-bg py-8 sm:py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
          Structured Campus Reporting
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl">
          Report a Lost or Found Item
        </h1>
        <p className="mt-2 text-sm text-[#B4BFB0]">
          Separate public details from private verification proof so only the
          real owner can claim a recovered item.
        </p>

        {isSupabaseEnabled && !isSupabaseAuthenticated && (
          <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#E78368]/40 bg-[#0E1D18]/90 px-4 py-3.5 text-xs text-[#F5C3B4] sm:flex-row sm:items-center">
            <span className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#E78368]" />
              <span>
                Sign in with your <strong>@rnsit.ac.in</strong> account to file
                a live report on the campus ledger.
              </span>
            </span>
            <Link to="/dashboard" className="shrink-0">
              <Button size="sm">Sign In on Dashboard</Button>
            </Link>
          </div>
        )}

        {initialTag && (
          <div className="mt-4 rounded-xl border border-[#E78368]/35 bg-[#E78368]/10 px-4 py-3 text-xs text-[#F5C3B4]">
            Pre-filled from scanned QR tag: <strong>{initialTag}</strong> (
            {initialZone})
          </div>
        )}

        {/* Live Duplicate Detection Banner */}
        {duplicateAlerts.length > 0 && (
          <div className="mt-5 rounded-2xl border border-[#E78368]/45 bg-[#0E1D18]/95 p-4 sm:p-5">
            <p className="flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider text-[#E78368]">
              <AlertTriangle className="size-4 shrink-0" />
              Possible Duplicate Report Detected
            </p>
            <p className="mt-1 text-xs text-[#B4BFB0]">
              An active {type} report with similar details already exists on the
              campus ledger. Inspect it first before filing a duplicate:
            </p>
            <div className="mt-3 space-y-2">
              {duplicateAlerts.map((dup) => (
                <Link
                  key={dup.candidate.id}
                  to={`/item/${dup.candidate.id}`}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#F3EDE0]/14 bg-[#1A3028] p-3 text-xs transition-colors hover:border-[#E78368]/60 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-mono-code text-[11px] text-[#E78368]">
                      {dup.candidate.id} · {dup.candidate.location}
                    </span>
                    <p className="font-medium text-[#F3EDE0]">
                      {dup.candidate.title}
                    </p>
                    <p className="text-[11px] text-[#9AA896]">
                      {dup.reasons.join(" · ")}
                    </p>
                  </div>
                  <Badge variant="warning" className="self-start sm:self-center">
                    {dup.similarity}% similar
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-6 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:mt-8 sm:p-8"
        >
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#C94C3A]/45 bg-[#C94C3A]/15 px-4 py-3 text-xs text-[#F7C5BE]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Separate Lost / Found Flow Toggle */}
          <div>
            <span className="mb-2 block font-mono-code text-xs uppercase tracking-wider text-[#9AA896]">
              Report Type
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(["found", "lost"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setType(mode)}
                  className={`rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer ${
                    type === mode
                      ? "border-[#E78368] bg-[#E78368] text-[#12231D]"
                      : "border-[#F3EDE0]/16 bg-[#0E1D18]/70 text-[#F3EDE0] hover:border-[#F3EDE0]/35"
                  }`}
                >
                  <p className="font-semibold capitalize">I {mode} an item</p>
                  <p
                    className={`mt-0.5 text-xs ${
                      type === mode ? "text-[#12231D]/80" : "text-[#9AA896]"
                    }`}
                  >
                    {mode === "found"
                      ? "Log a found belonging for owner verification"
                      : "Search & alert the campus matching engine"}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rep-title"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Item Title *
              </label>
              <Input
                id="rep-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Matte Black Wireless Earbuds"
              />
            </div>

            <div>
              <label
                htmlFor="rep-category"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Category *
              </label>
              <select
                id="rep-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="h-11 sm:h-10 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-base sm:text-sm text-[#F3EDE0]"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="rep-color"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Primary Color *
              </label>
              <Input
                id="rep-color"
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g., Black, Silver, Blue"
              />
            </div>

            <div>
              <label
                htmlFor="rep-date"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Date *
              </label>
              <Input
                id="rep-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="rep-time"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Approximate Time *
              </label>
              <Input
                id="rep-time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rep-location"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Campus Zone *
              </label>
              <select
                id="rep-location"
                value={location}
                onChange={(e) => setLocation(e.target.value as CampusZone)}
                className="h-11 sm:h-10 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-base sm:text-sm text-[#F3EDE0]"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rep-loc-detail"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Specific Spot
              </label>
              <Input
                id="rep-loc-detail"
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="e.g., 2nd Floor Bay 4, Room 302"
              />
            </div>
          </div>

          {type === "found" && (
            <div>
              <label
                htmlFor="rep-custodian"
                className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                Current Custodian / Handover Desk
              </label>
              <Input
                id="rep-custodian"
                value={custodianHolder}
                onChange={(e) => setCustodianHolder(e.target.value)}
                placeholder="e.g., Main Gate Security Office, Library Desk"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="rep-desc"
              className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
            >
              Public Description *
            </label>
            <Textarea
              id="rep-desc"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="General appearance safe to show publicly (avoid writing unique serial numbers or secrets here)."
            />
          </div>

          {/* Public Item Preview Photo (Strictly separated from Private Ownership Evidence) */}
          <div className="rounded-xl border border-[#F3EDE0]/14 bg-[#0E1D18]/65 p-4 space-y-3">
            <div>
              <label
                htmlFor="rep-photo"
                className="flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
              >
                <ImagePlus className="size-3.5 shrink-0 text-[#E78368]" />
                Public Preview Photo (Optional · JPEG, PNG, WebP · Max 3 MB)
              </label>
              <p className="mt-1 text-xs leading-relaxed text-[#9AA896]">
                This photo appears publicly on Explore. Never photograph
                visible USN numbers, barcodes, serial numbers, phone numbers, or
                hidden stickers—describe those in the Sealed Private Proof box
                below instead.
              </p>
            </div>

            {category === "ID Cards & Belongings" && (
              <div className="flex items-start gap-2 rounded-lg border border-[#E78368]/35 bg-[#E78368]/10 px-3 py-2 text-[11px] text-[#F5C3B4]">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  ID cards contain sensitive personal identifiers. Skip the
                  public photo or cover the name, USN, barcode, and photo before
                  uploading.
                </span>
              </div>
            )}

            <input
              id="rep-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="block w-full text-xs text-[#B4BFB0] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F3EDE0] file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-[#142620] hover:file:bg-[#FAF7F0] cursor-pointer"
            />

            {photoError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs text-[#F7C5BE]"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                {photoError}
              </p>
            )}

            {photoPreviewUrl && photoFile && (
              <div className="space-y-3 pt-1">
                <div className="relative inline-block">
                  <img
                    src={photoPreviewUrl}
                    alt="Public preview before upload"
                    className="h-40 w-full rounded-xl border border-[#F3EDE0]/15 object-cover sm:w-auto"
                  />
                  <button
                    type="button"
                    onClick={clearSelectedPhoto}
                    aria-label="Remove selected photo"
                    className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-[#0E1D18]/85 text-[#F3EDE0] hover:bg-[#C94C3A] cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#D9D1C0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoPrivacyConfirmed}
                    onChange={(e) => setPhotoPrivacyConfirmed(e.target.checked)}
                    className="mt-0.5 size-4 accent-[#E78368]"
                  />
                  <span>
                    I confirm this public preview photo hides private
                    identifiers (no readable ID/USN, phone number, serial
                    number, or secret ownership mark).
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Sealed Private Details */}
          <div className="rounded-xl border border-[#E78368]/30 bg-[#0E1D18]/85 p-4">
            <label
              htmlFor="rep-private"
              className="flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider text-[#E78368]"
            >
              <Lock className="size-3.5 shrink-0" />
              Sealed Private Ownership Proof *
            </label>
            <p className="mt-1 text-xs text-[#9AA896]">
              Isolated in a private database table and never published on
              Explore. Used solely by RNSIT custodians to verify ownership
              claims.
            </p>
            <Textarea
              id="rep-private"
              required
              className="mt-3"
              value={privateDetails}
              onChange={(e) => setPrivateDetails(e.target.value)}
              placeholder="e.g., Sticker inside lid, engraving, wallpaper description, contents inside pocket..."
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              {submitting
                ? photoFile && isSupabaseEnabled
                  ? "Uploading Photo & Saving…"
                  : "Saving Report…"
                : `Submit ${type === "found" ? "Found" : "Lost"} Report`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
