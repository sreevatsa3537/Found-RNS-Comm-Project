import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Flag,
  Lock,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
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

  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);
  const [evidence, setEvidence] = useState("");
  const [identifyingMarks, setIdentifyingMarks] = useState("");
  const [claimConfirmation, setClaimConfirmation] = useState<string | null>(null);

  const [flagItem, setFlagItem] = useState<ItemReport | null>(null);
  const [flagReason, setFlagReason] = useState("");

  const hasActiveFilters =
    query.trim() !== "" ||
    typeFilter !== "all" ||
    categoryFilter !== "all" ||
    zoneFilter !== "all" ||
    statusFilter !== "all";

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

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !evidence.trim()) return;
    const claim = submitClaim(selectedItem.id, evidence, identifyingMarks);
    setClaimConfirmation(
      `Claim ${claim.id} submitted. Your private proof is sealed for RNSIT Custodian verification.`
    );
    setEvidence("");
    setIdentifyingMarks("");
  };

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagItem) return;
    flagSuspiciousReport(flagItem.id, flagReason || "Suspicious or duplicate listing");
    setFlagItem(null);
    setFlagReason("");
  };

  return (
    <div className="min-h-screen forest-ledger-bg py-12">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Search &amp; Discovery
            </p>
            <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#F3EDE0] sm:text-5xl">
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

        {/* Filter Bar */}
        <div className="mb-8 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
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
              className="h-10 rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-sm text-[#F3EDE0] md:col-span-2"
            >
              <option value="all">Lost &amp; Found</option>
              <option value="found">Found Only</option>
              <option value="lost">Lost Only</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-sm text-[#F3EDE0] md:col-span-2"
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
              className="h-10 rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-sm text-[#F3EDE0] md:col-span-2"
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
              className="h-10 rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-sm text-[#F3EDE0] md:col-span-2"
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
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-12 text-center">
            <p className="font-editorial text-2xl text-[#F3EDE0]">
              No matching campus reports found.
            </p>
            <p className="mt-2 text-sm text-[#B4BFB0]">
              Try clearing one of the filters or log a new report so the
              rule-based match engine can watch for it.
            </p>
            {hasActiveFilters && (
              <Button size="sm" variant="outline" className="mt-4" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const suggestions = computePotentialMatches(item, items);
              const itemClaimsCount = claims.filter(
                (c) => c.itemId === item.id
              ).length;

              return (
                <SpotlightCard key={item.id} className="flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/item/${item.id}`}
                      className="font-mono-code text-xs text-[#E78368] hover:underline"
                    >
                      {item.id}
                    </Link>
                    <div className="flex items-center gap-1.5">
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
                        className="h-40 w-full rounded-xl object-cover border border-[#F3EDE0]/10"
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
                      <MapPin className="size-3.5 text-[#E78368]" />
                      {item.location} · {item.locationDetail}
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="size-3.5 text-[#9AA896]" />
                      {item.date} at {item.time} · Color: {item.color}
                    </p>
                    <p className="flex items-center gap-2 text-[#9AA896]">
                      <Lock className="size-3.5" />
                      Private verification proof sealed ({itemClaimsCount}{" "}
                      claim{itemClaimsCount === 1 ? "" : "s"})
                    </p>
                  </div>

                  {/* Rule-based Potential Match Suggestions */}
                  {suggestions.length > 0 && (
                    <Link
                      to={`/item/${suggestions[0].candidate.id}`}
                      className="mt-4 block rounded-xl border border-[#E78368]/30 bg-[#0E1D18]/80 p-3 transition-colors hover:border-[#E78368]/65"
                    >
                      <p className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#E78368]">
                        <Sparkles className="size-3" />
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
                      <AlertTriangle className="size-3.5" />
                      Under moderation review
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                    {item.type === "found" &&
                    item.status !== "Returned" &&
                    item.status !== "Closed/Withdrawn" ? (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedItem(item);
                          setClaimConfirmation(null);
                        }}
                      >
                        <ShieldCheck className="size-3.5" />
                        Claim Ownership
                      </Button>
                    ) : (
                      <Link
                        to={`/item/${item.id}`}
                        className="inline-flex items-center gap-1 font-mono-code text-[11px] text-[#D9D1C0] hover:text-[#E78368]"
                      >
                        Open Passport
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    )}

                    <Link
                      to={`/item/${item.id}`}
                      className="rounded-lg border border-[#F3EDE0]/14 p-2 text-[#D9D1C0] hover:border-[#E78368]/50 hover:text-[#E78368]"
                      aria-label={`Open item passport for ${item.id}`}
                      title="Open Item Passport"
                    >
                      <ArrowUpRight className="size-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setFlagItem(item)}
                      className="rounded-lg border border-[#F3EDE0]/14 p-2 text-[#9AA896] hover:border-[#E78368]/50 hover:text-[#E78368] cursor-pointer"
                      aria-label={`Flag ${item.id} as suspicious`}
                      title="Flag suspicious report"
                    >
                      <Flag className="size-3.5" />
                    </button>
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
                  <Button onClick={() => setSelectedItem(null)}>Done</Button>
                </div>
              ) : (
                <form onSubmit={handleClaimSubmit} className="space-y-4">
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

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedItem(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">Submit Sealed Claim</Button>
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
                <Textarea
                  required
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Describe why moderators should review this listing..."
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setFlagItem(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="destructive">
                    Flag for Review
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
