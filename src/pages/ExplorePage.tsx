import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Flag,
  Lock,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SpotlightCard } from "@/components/SpotlightCard";
import { useFound } from "@/context/FoundContext";
import { computePotentialMatches } from "@/lib/matching";
import {
  CAMPUS_ZONES,
  ITEM_CATEGORIES,
  type ItemReport,
  type ItemStatus,
} from "@/types/found";

export default function ExplorePage() {
  const [searchParams] = useSearchParams();
  const { items, claims, submitClaim, flagSuspiciousReport } = useFound();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "found" | "lost">("all");
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get("category") || "all"
  );
  const [zoneFilter, setZoneFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ItemStatus>("all");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(
    Boolean(searchParams.get("category"))
  );

  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);
  const [evidence, setEvidence] = useState("");
  const [identifyingMarks, setIdentifyingMarks] = useState("");
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimConfirmation, setClaimConfirmation] = useState<string | null>(null);

  const [flagItem, setFlagItem] = useState<ItemReport | null>(null);
  const [flagReason, setFlagReason] = useState("");
  const [flagSubmitting, setFlagSubmitting] = useState(false);
  const [flagError, setFlagError] = useState<string | null>(null);

  const activeFilterCount = [
    typeFilter !== "all",
    categoryFilter !== "all",
    zoneFilter !== "all",
    statusFilter !== "all",
  ].filter(Boolean).length;

  const hasActiveFilters = query.trim() !== "" || activeFilterCount > 0;

  const clearFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setZoneFilter("all");
    setStatusFilter("all");
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (zoneFilter !== "all" && item.location !== zoneFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.locationDetail.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q)
      );
    });
  }, [items, query, typeFilter, categoryFilter, zoneFilter, statusFilter]);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !evidence.trim()) return;
    setClaimError(null);
    setClaimSubmitting(true);
    try {
      const res = await submitClaim(selectedItem.id, evidence, identifyingMarks);
      if (!res.ok || !res.claim) {
        setClaimError(res.error ?? "Unable to submit ownership claim.");
        return;
      }
      setClaimConfirmation(
        `Claim ${res.claim.id} submitted. Your private proof is sealed for RNSIT Custodian verification.`
      );
      setEvidence("");
      setIdentifyingMarks("");
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleFlagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagItem) return;
    setFlagError(null);
    setFlagSubmitting(true);
    try {
      const res = await flagSuspiciousReport(
        flagItem.id,
        flagReason || "Suspicious or duplicate listing"
      );
      if (!res.ok) {
        setFlagError(res.error ?? "Unable to submit moderation flag.");
        return;
      }
      setFlagItem(null);
      setFlagReason("");
    } finally {
      setFlagSubmitting(false);
    }
  };

  const selectClass =
    "h-11 sm:h-10 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-base sm:text-sm text-[#F3EDE0] md:col-span-2";

  return (
    <div className="min-h-screen forest-ledger-bg py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Search &amp; Discovery
            </p>
            <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl">
              Explore Campus Listings
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#B4BFB0]">
              Public cards intentionally omit private ownership proof and
              personal contact info. Match confidence badges are suggestions
              only—never automatic confirmation.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start">
            <Badge variant="sage">{filteredItems.length} item(s) shown</Badge>
            {hasActiveFilters && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Filter Bar — Search + Collapsible Mobile Filters Drawer */}
        <div className="mb-6 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-4 sm:mb-8 sm:p-5">
          <div className="flex items-center gap-2 md:hidden">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-[#9AA896]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, ID, block..."
                className="pl-9"
              />
            </div>
            <Button
              type="button"
              variant={
                mobileFiltersOpen || activeFilterCount > 0
                  ? "default"
                  : "outline"
              }
              className="h-11 shrink-0 px-3.5"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
            >
              <SlidersHorizontal className="size-4" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
          </div>

          <div
            className={`${
              mobileFiltersOpen ? "mt-3 grid" : "hidden"
            } gap-3 md:mt-0 md:grid md:grid-cols-12`}
          >
            <div className="relative hidden md:col-span-4 md:block">
              <Search className="pointer-events-none absolute top-3 left-3 size-4 text-[#9AA896]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, ID, color, block..."
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by report type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | "found" | "lost")
              }
              className={selectClass}
            >
              <option value="all">Lost &amp; Found</option>
              <option value="found">Found Only</option>
              <option value="lost">Lost Only</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={selectClass}
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by campus zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className={selectClass}
            >
              <option value="all">All Campus Zones</option>
              {CAMPUS_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by item status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | ItemStatus)
              }
              className={selectClass}
            >
              <option value="all">All Statuses</option>
              <option value="Reported">Reported</option>
              <option value="Potential Match">Potential Match</option>
              <option value="Returned">Returned</option>
              <option value="Closed/Withdrawn">Closed/Withdrawn</option>
            </select>
          </div>
        </div>

        {/* Listings Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-10 text-center sm:p-12">
            <p className="font-editorial text-2xl text-[#F3EDE0]">
              No matching campus reports found.
            </p>
            <p className="mt-2 text-sm text-[#B4BFB0]">
              Try clearing one of the filters or log a new report so the
              rule-based match engine can watch for it.
            </p>
            {hasActiveFilters && (
              <Button
                size="sm"
                variant="outline"
                className="mt-4"
                onClick={clearFilters}
              >
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const suggestions = computePotentialMatches(item, items);
              const itemClaimsCount = claims.filter(
                (c) => c.itemId === item.id
              ).length;

              return (
                <SpotlightCard key={item.id} className="flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/item/${item.id}`}
                      className="font-mono-code text-xs text-[#E78368] hover:underline"
                    >
                      {item.id}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={item.type === "found" ? "default" : "cream"}
                      >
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
                  </div>

                  {item.photoUrl && (
                    <Link to={`/item/${item.id}`} className="mt-4 block">
                      <img
                        src={item.photoUrl}
                        alt={item.title}
                        className="h-44 w-full rounded-xl border border-[#F3EDE0]/10 object-cover sm:h-40"
                      />
                    </Link>
                  )}

                  <Link to={`/item/${item.id}`}>
                    <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#F3EDE0] transition-colors hover:text-[#E78368]">
                      {item.title}
                    </h2>
                  </Link>

                  <p className="mt-2 text-sm leading-relaxed text-[#B4BFB0]">
                    {item.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-[#D9D1C0]">
                    <p className="flex items-center gap-2">
                      <MapPin className="size-3.5 shrink-0 text-[#E78368]" />
                      <span>
                        {item.location} · {item.locationDetail}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="size-3.5 shrink-0 text-[#9AA896]" />
                      <span>
                        {item.date} at {item.time} · Color: {item.color}
                      </span>
                    </p>
                    <p className="flex items-center gap-2 text-[#9AA896]">
                      <Lock className="size-3.5 shrink-0" />
                      <span>
                        Private verification proof sealed
                        {itemClaimsCount > 0
                          ? ` (${itemClaimsCount} visible claim${
                              itemClaimsCount === 1 ? "" : "s"
                            })`
                          : ""}
                      </span>
                    </p>
                  </div>

                  {/* Rule-based Potential Match Suggestions */}
                  {suggestions.length > 0 && (
                    <Link
                      to={`/item/${suggestions[0].candidate.id}`}
                      className="mt-4 block rounded-xl border border-[#E78368]/30 bg-[#0E1D18]/80 p-3 transition-colors hover:border-[#E78368]/65"
                    >
                      <p className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#E78368]">
                        <Sparkles className="size-3 shrink-0" />
                        Potential Match Suggestion ({suggestions[0].confidence}%
                        confidence)
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#F3EDE0]">
                        {suggestions[0].candidate.id} —{" "}
                        {suggestions[0].candidate.title}
                      </p>
                      <p className="mt-1 text-[11px] text-[#9AA896]">
                        {suggestions[0].reasons.join(" · ")}. Suggestion only —
                        requires custodian verification.
                      </p>
                    </Link>
                  )}

                  {item.suspiciousFlag?.flagged && (
                    <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#F5C3B4]">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      Under moderation review
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                    {item.type === "found" &&
                    item.status !== "Returned" &&
                    item.status !== "Closed/Withdrawn" ? (
                      <Button
                        size="sm"
                        className="h-10 flex-1 sm:h-9"
                        onClick={() => {
                          setSelectedItem(item);
                          setClaimConfirmation(null);
                          setClaimError(null);
                        }}
                      >
                        <ShieldCheck className="size-3.5" />
                        Claim Ownership
                      </Button>
                    ) : (
                      <Link
                        to={`/item/${item.id}`}
                        className="inline-flex min-h-[40px] items-center gap-1 font-mono-code text-[11px] text-[#D9D1C0] transition-colors hover:text-[#E78368]"
                      >
                        Open Passport
                      </Link>
                    )}

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to={`/item/${item.id}`}
                        className="flex size-10 items-center justify-center rounded-lg border border-[#F3EDE0]/14 text-[#D9D1C0] transition-colors hover:border-[#E78368]/50 hover:text-[#E78368] sm:size-9"
                        aria-label={`Open item passport for ${item.id}`}
                        title="Open Item Passport"
                      >
                        <ArrowUpRight className="size-4 sm:size-3.5" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setFlagItem(item);
                          setFlagError(null);
                        }}
                        className="flex size-10 items-center justify-center rounded-lg border border-[#F3EDE0]/14 text-[#9AA896] transition-colors hover:border-[#E78368]/50 hover:text-[#E78368] cursor-pointer sm:size-9"
                        aria-label={`Flag ${item.id} as suspicious`}
                        title="Flag suspicious report"
                      >
                        <Flag className="size-4 sm:size-3.5" />
                      </button>
                    </div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Private Ownership Claim Dialog */}
      <Dialog
        open={!!selectedItem}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
      >
        <DialogContent onClose={() => setSelectedItem(null)}>
          {selectedItem && (
            <>
              <DialogHeader>
                <p className="font-mono-code text-xs uppercase tracking-wider text-[#E78368]">
                  Private Ownership Claim · {selectedItem.id}
                </p>
                <DialogTitle>{selectedItem.title}</DialogTitle>
                <DialogDescription>
                  Share details only the true owner would know (serial numbers,
                  stickers, contents, lock-screen notes). Evidence is strictly
                  sealed for RNSIT custodian verification.
                </DialogDescription>
              </DialogHeader>

              {claimConfirmation ? (
                <div className="space-y-4 rounded-xl border border-[#9AA896]/30 bg-[#0E1D18] p-5">
                  <p className="text-sm text-[#F3EDE0]">{claimConfirmation}</p>
                  <p className="text-xs text-[#B4BFB0]">
                    Note: If approved for handover, you will receive a 6-digit
                    Handover PIN in your Dashboard. The item is marked Returned
                    only after physical collection is confirmed.
                  </p>
                  <Button
                    className="w-full sm:w-auto"
                    onClick={() => setSelectedItem(null)}
                  >
                    Done
                  </Button>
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
                      htmlFor="claim-evidence"
                      className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
                    >
                      Private Ownership Proof *
                    </label>
                    <Textarea
                      id="claim-evidence"
                      required
                      value={evidence}
                      onChange={(e) => setEvidence(e.target.value)}
                      placeholder="Describe hidden stickers, engravings, Bluetooth name, contents, or purchase details..."
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="claim-marks"
                      className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
                    >
                      Additional Identifying Marks / Context
                    </label>
                    <Input
                      id="claim-marks"
                      value={identifyingMarks}
                      onChange={(e) => setIdentifyingMarks(e.target.value)}
                      placeholder="e.g., Scuff on left corner, approximate time misplaced"
                    />
                  </div>

                  <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => setSelectedItem(null)}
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
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Flag Suspicious Activity Dialog */}
      <Dialog
        open={!!flagItem}
        onOpenChange={(open) => {
          if (!open) setFlagItem(null);
        }}
      >
        <DialogContent onClose={() => setFlagItem(null)}>
          {flagItem && (
            <>
              <DialogHeader>
                <DialogTitle>Flag Report {flagItem.id}</DialogTitle>
                <DialogDescription>
                  Alert campus moderators if this listing appears duplicate,
                  inaccurate, or exposes sensitive private information.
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
                  placeholder="Describe why moderators should review this listing..."
                />
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => setFlagItem(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={flagSubmitting}
                    className="w-full sm:w-auto"
                  >
                    {flagSubmitting ? "Submitting…" : "Flag for Review"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
