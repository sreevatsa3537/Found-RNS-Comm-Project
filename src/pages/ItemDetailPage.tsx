import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Flag,
  Lock,
  MapPin,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFound } from "@/context/FoundContext";
import { computePotentialMatches } from "@/lib/matching";

const STEPS = [
  { key: "Reported", label: "Reported" },
  { key: "Potential Match", label: "Match / Claim" },
  { key: "Approved", label: "Approved for Handover" },
  { key: "Returned", label: "Physically Returned" },
];

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    items,
    claims,
    auditLog,
    currentUser,
    submitClaim,
    flagSuspiciousReport,
  } = useFound();

  const item = items.find((i) => i.id.toLowerCase() === (id ?? "").toLowerCase());

  const [claimOpen, setClaimOpen] = useState(false);
  const [evidence, setEvidence] = useState("");
  const [identifyingMarks, setIdentifyingMarks] = useState("");
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);

  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState("");
  const [flagSubmitting, setFlagSubmitting] = useState(false);
  const [flagError, setFlagError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const itemClaims = useMemo(
    () => (item ? claims.filter((c) => c.itemId === item.id) : []),
    [claims, item]
  );

  const suggestions = useMemo(
    () => (item ? computePotentialMatches(item, items) : []),
    [item, items]
  );

  const itemAudit = useMemo(() => {
    if (!item) return [];
    const claimIds = new Set(itemClaims.map((c) => c.id));
    return auditLog.filter(
      (entry) =>
        entry.targetId === item.id ||
        claimIds.has(entry.targetId) ||
        entry.summary.includes(item.id)
    );
  }, [auditLog, item, itemClaims]);

  if (!item) {
    return (
      <div className="min-h-screen forest-ledger-bg py-16 sm:py-24">
        <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
            Item Passport Unavailable
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-4xl">
            Report {id ?? ""} was not found.
          </h1>
          <p className="mt-3 text-sm text-[#B4BFB0]">
            The QR tag or reference link may have expired or belongs to a
            cleared session.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/explore" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto">
                Explore Campus Listings
              </Button>
            </Link>
            <Link to="/" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto">
                Back Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canViewSealedProof =
    Boolean(item.privateDetails) &&
    (currentUser.role === "admin" ||
      currentUser.role === "custodian" ||
      (Boolean(currentUser.id) && currentUser.id === item.reporterId));

  const hasApprovedClaim = itemClaims.some(
    (c) => c.status === "Approved for Handover"
  );

  const activeStepIndex =
    item.status === "Returned"
      ? 3
      : hasApprovedClaim || item.handoverRecord?.approvedClaimId
      ? 2
      : item.status === "Potential Match" || itemClaims.length > 0
      ? 1
      : 0;

  const passportUrl = `${window.location.origin}/item/${item.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(passportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-secure context
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidence.trim()) return;
    setClaimError(null);
    setClaimSubmitting(true);
    try {
      const res = await submitClaim(item.id, evidence, identifyingMarks);
      if (!res.ok || !res.claim) {
        setClaimError(res.error ?? "Unable to submit ownership claim.");
        return;
      }
      setClaimMsg(
        `Claim ${res.claim.id} submitted. Your private ownership proof is sealed for RNSIT Custodian verification.`
      );
      setEvidence("");
      setIdentifyingMarks("");
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleFlagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlagError(null);
    setFlagSubmitting(true);
    try {
      const res = await flagSuspiciousReport(
        item.id,
        flagReason || "Flagged from item passport for moderator review"
      );
      if (!res.ok) {
        setFlagError(res.error ?? "Unable to submit moderation flag.");
        return;
      }
      setFlagOpen(false);
      setFlagReason("");
    } finally {
      setFlagSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen forest-ledger-bg py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="no-print mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Link
            to="/explore"
            className="inline-flex min-h-[36px] items-center gap-1.5 font-mono-code text-xs uppercase tracking-wider text-[#B4BFB0] hover:text-[#E78368]"
          >
            <ArrowLeft className="size-3.5" />
            Back to Campus Directory
          </Link>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-10 flex-1 sm:h-8 sm:flex-none"
              onClick={handleCopy}
            >
              {copied ? (
                <Check className="size-3.5" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied ? "Link Copied" : "Copy Link"}
            </Button>
            <Button
              size="sm"
              variant="cream"
              className="h-10 flex-1 sm:h-8 sm:flex-none"
              onClick={() => window.print()}
            >
              <Printer className="size-3.5" />
              Print Passport
            </Button>
          </div>
        </div>

        <div className="grid gap-6 sm:gap-8 lg:grid-cols-12">
          {/* Primary Passport Card */}
          <div className="space-y-6 lg:col-span-8">
            <div className="print-card rounded-2xl border border-[#F3EDE0]/16 bg-[#1A3028]/92 p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-sm font-semibold text-[#E78368]">
                    {item.id}
                  </span>
                  <Badge variant={item.type === "found" ? "default" : "cream"}>
                    {item.type.toUpperCase()}
                  </Badge>
                  <Badge
                    variant={
                      item.status === "Returned"
                        ? "sage"
                        : item.status === "Closed/Withdrawn"
                        ? "outline"
                        : "forest"
                    }
                  >
                    {item.status}
                  </Badge>
                </div>
                <span className="font-mono-code text-[11px] text-[#9AA896]">
                  Category: {item.category}
                </span>
              </div>

              <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl">
                {item.title}
              </h1>

              {item.photoUrl && (
                <img
                  src={item.photoUrl}
                  alt={item.title}
                  className="mt-5 max-h-72 w-full rounded-xl border border-[#F3EDE0]/14 object-cover sm:mt-6 sm:max-h-80"
                />
              )}

              <p className="mt-4 text-sm leading-relaxed text-[#D9D1C0] sm:mt-5 sm:text-base">
                {item.description}
              </p>

              <div className="mt-5 grid gap-3 rounded-xl border border-[#F3EDE0]/12 bg-[#0E1D18]/80 p-4 text-xs text-[#D9D1C0] sm:mt-6 sm:grid-cols-2">
                <p className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-[#E78368]" />
                  <span>
                    <strong className="text-[#F3EDE0]">Zone:</strong>{" "}
                    {item.location} ({item.locationDetail})
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="size-4 shrink-0 text-[#9AA896]" />
                  <span>
                    <strong className="text-[#F3EDE0]">Logged:</strong>{" "}
                    {item.date} at {item.time}
                  </span>
                </p>
                <p>
                  <strong className="text-[#F3EDE0]">Primary Color:</strong>{" "}
                  {item.color}
                </p>
                <p>
                  <strong className="text-[#F3EDE0]">Custodian Desk:</strong>{" "}
                  {item.custodianHolder}
                </p>
              </div>

              {/* Handover Rule Lifecycle Stepper */}
              <div className="mt-6 sm:mt-7">
                <p className="mb-3 font-mono-code text-[11px] uppercase tracking-wider text-[#9AA896]">
                  Verified Custody Lifecycle
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {STEPS.map((step, idx) => {
                    const reached =
                      item.status !== "Closed/Withdrawn" &&
                      idx <= activeStepIndex;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-xl border px-3 py-2.5 text-xs ${
                          reached
                            ? "border-[#E78368]/50 bg-[#E78368]/15 text-[#F3EDE0]"
                            : "border-[#F3EDE0]/10 bg-[#0E1D18]/60 text-[#9AA896]"
                        }`}
                      >
                        <p className="font-mono-code text-[10px] text-[#E78368]">
                          0{idx + 1}
                        </p>
                        <p className="mt-0.5 font-medium">{step.label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Separator className="my-6" />

              {/* Privacy-First Sealed Proof Panel */}
              <div className="rounded-xl border border-[#9AA896]/25 bg-[#0E1D18]/85 p-4">
                <p className="flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-wider text-[#E78368]">
                  <Lock className="size-3.5 shrink-0" />
                  Sealed Ownership Proof
                </p>
                {canViewSealedProof ? (
                  <p className="mt-2 text-sm text-[#F3EDE0]">
                    {item.privateDetails}
                  </p>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-[#9AA896]">
                    Hidden on public listings to protect true ownership. Submit
                    a private claim with identifying details so RNSIT custodians
                    can compare against this sealed record.
                  </p>
                )}
              </div>

              {item.suspiciousFlag?.flagged && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E78368]/40 bg-[#E78368]/10 px-4 py-3 text-xs text-[#F5C3B4]">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    Flagged for moderator review: {item.suspiciousFlag.reason}
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="no-print mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {item.type === "found" &&
                  item.status !== "Returned" &&
                  item.status !== "Closed/Withdrawn" && (
                    <Button
                      className="h-11 w-full sm:h-10 sm:w-auto"
                      onClick={() => {
                        setClaimOpen(true);
                        setClaimMsg(null);
                        setClaimError(null);
                      }}
                    >
                      <ShieldCheck className="size-4" />
                      Submit Private Ownership Claim
                    </Button>
                  )}

                {item.status === "Returned" && item.handoverRecord && (
                  <div className="flex items-center gap-2 text-xs text-[#9AA896]">
                    <CheckCircle2 className="size-4 shrink-0 text-[#E78368]" />
                    <span>
                      Physical collection confirmed by{" "}
                      {item.handoverRecord.returnedConfirmedBy} at{" "}
                      {item.handoverRecord.handoverDesk}.
                    </span>
                  </div>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFlagOpen(true);
                    setFlagError(null);
                  }}
                  className="h-10 w-full sm:ml-auto sm:h-8 sm:w-auto"
                >
                  <Flag className="size-3.5" />
                  Flag Listing
                </Button>
              </div>
            </div>

            {/* Potential Match Suggestions */}
            {suggestions.length > 0 && (
              <div className="no-print rounded-2xl border border-[#E78368]/30 bg-[#1A3028]/90 p-5 sm:p-6">
                <p className="flex items-center gap-1.5 font-mono-code text-xs uppercase tracking-wider text-[#E78368]">
                  <Sparkles className="size-3.5 shrink-0" />
                  Rule-Based Potential Match Suggestions ({suggestions.length})
                </p>
                <p className="mt-1 text-xs text-[#B4BFB0]">
                  Automated suggestions compare category, keywords, color,
                  campus zone, and date—never automatic ownership proof.
                </p>

                <div className="mt-4 space-y-3">
                  {suggestions.map((m) => (
                    <Link
                      key={m.candidate.id}
                      to={`/item/${m.candidate.id}`}
                      className="block rounded-xl border border-[#F3EDE0]/14 bg-[#0E1D18]/85 p-4 transition-colors hover:border-[#E78368]/60"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-code text-xs text-[#E78368]">
                          {m.candidate.id} · {m.candidate.type.toUpperCase()}
                        </span>
                        <Badge variant="default">{m.confidence}% match</Badge>
                      </div>
                      <p className="mt-1 font-editorial text-2xl text-[#F3EDE0]">
                        {m.candidate.title}
                      </p>
                      <p className="mt-1 text-xs text-[#9AA896]">
                        {m.reasons.join(" · ")}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Scoped Audit History */}
            <div className="no-print rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/80 p-5 sm:p-6">
              <p className="flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]">
                <ClipboardList className="size-3.5 text-[#E78368]" />
                Item Audit History ({itemAudit.length})
              </p>
              {itemAudit.length === 0 ? (
                <p className="mt-3 text-xs text-[#9AA896]">
                  No audit events visible for this session.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {itemAudit.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-1 rounded-xl border border-[#F3EDE0]/10 bg-[#0E1D18]/75 p-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <span className="font-mono-code text-[10px] text-[#E78368]">
                          {entry.action}
                        </span>
                        <p className="text-[#F3EDE0]">{entry.summary}</p>
                      </div>
                      <span className="shrink-0 font-mono-code text-[10px] text-[#9AA896]">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Rail: Printable QR Passport Tag */}
          <div className="lg:col-span-4">
            <div className="print-card cream-paper-surface mx-auto max-w-sm rounded-2xl border-2 border-[#E5DCC9] p-6 text-[#142620] shadow-2xl lg:sticky lg:top-24 lg:max-w-none">
              <div className="flex items-center justify-between border-b border-[#142620]/15 pb-3">
                <span className="font-script text-3xl text-[#D66B4F]">
                  Found
                </span>
                <Badge variant="forest">ITEM PASSPORT</Badge>
              </div>

              <div className="my-5 flex justify-center rounded-xl border border-[#142620]/12 bg-[#FAF7F0] p-4 sm:p-5">
                <QRCodeSVG
                  value={passportUrl}
                  size={172}
                  bgColor="#FAF7F0"
                  fgColor="#142620"
                  level="M"
                />
              </div>

              <p className="font-mono-code text-xs font-semibold text-[#B8543A]">
                {item.id} · {item.type.toUpperCase()}
              </p>
              <h2 className="mt-1 font-editorial text-2xl font-semibold">
                {item.title}
              </h2>
              <p className="mt-1 text-xs text-[#27463C]">
                Custodian: {item.custodianHolder}
              </p>
              <p className="mt-3 border-t border-[#142620]/12 pt-3 text-[11px] leading-relaxed text-[#27463C]">
                Scan this campus passport QR code to check recovery status, view
                desk location, or submit a sealed ownership claim.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Private Claim Dialog */}
      <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
        <DialogContent onClose={() => setClaimOpen(false)}>
          <DialogHeader>
            <p className="font-mono-code text-xs uppercase tracking-wider text-[#E78368]">
              Private Ownership Claim · {item.id}
            </p>
            <DialogTitle>{item.title}</DialogTitle>
            <DialogDescription>
              Describe private identifying details only the rightful owner would
              know. Evidence stays sealed for RNSIT custodians.
            </DialogDescription>
          </DialogHeader>

          {claimMsg ? (
            <div className="space-y-4 rounded-xl border border-[#9AA896]/30 bg-[#0E1D18] p-5">
              <p className="text-sm text-[#F3EDE0]">{claimMsg}</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link to="/dashboard" className="w-full sm:w-auto">
                  <Button size="sm" className="w-full sm:w-auto">
                    Track in Dashboard
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => setClaimOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleClaimSubmit} className="space-y-4">
              {claimError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#C94C3A]/45 bg-[#C94C3A]/15 px-3.5 py-2.5 text-xs text-[#F7C5BE]"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{claimError}</span>
                </div>
              )}
              <div>
                <label
                  htmlFor="passport-claim-evidence"
                  className="mb-1.5 block font-mono-code text-xs uppercase text-[#F3EDE0]"
                >
                  Private Ownership Proof *
                </label>
                <Textarea
                  id="passport-claim-evidence"
                  required
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder="Serial numbers, hidden stickers, engravings, Bluetooth name, or contents..."
                />
              </div>
              <div>
                <label
                  htmlFor="passport-claim-marks"
                  className="mb-1.5 block font-mono-code text-xs uppercase text-[#F3EDE0]"
                >
                  Additional Identifying Marks
                </label>
                <Input
                  id="passport-claim-marks"
                  value={identifyingMarks}
                  onChange={(e) => setIdentifyingMarks(e.target.value)}
                  placeholder="Optional wear marks, approximate time misplaced..."
                />
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => setClaimOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={claimSubmitting}
                  className="w-full sm:w-auto"
                >
                  {claimSubmitting ? "Submitting…" : "Submit Sealed Claim"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Flag Dialog */}
      <Dialog open={flagOpen} onOpenChange={setFlagOpen}>
        <DialogContent onClose={() => setFlagOpen(false)}>
          <DialogHeader>
            <DialogTitle>Flag Report {item.id}</DialogTitle>
            <DialogDescription>
              Notify campus custodians if this report is duplicate, inaccurate,
              or reveals private contact/ID details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleFlagSubmit} className="space-y-4">
            {flagError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#C94C3A]/45 bg-[#C94C3A]/15 px-3.5 py-2.5 text-xs text-[#F7C5BE]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{flagError}</span>
              </div>
            )}
            <Textarea
              required
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="Reason for moderator review..."
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setFlagOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={flagSubmitting}
                className="w-full sm:w-auto"
              >
                {flagSubmitting ? "Submitting…" : "Submit Flag"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
