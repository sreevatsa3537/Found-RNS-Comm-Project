import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFound } from "@/context/FoundContext";
import {
  CAMPUS_ZONES,
  ITEM_CATEGORIES,
  type UserRole,
} from "@/types/found";

export default function AdminDeskPage() {
  const {
    currentUser,
    users,
    items,
    claims,
    auditLog,
    isSupabaseEnabled,
    isSupabaseAuthenticated,
    markClaimUnderVerification,
    approveClaimForHandover,
    rejectClaim,
    confirmPhysicalHandover,
    clearSuspiciousFlag,
    withdrawReport,
    assignUserRole,
  } = useFound();

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [handoverDesks, setHandoverDesks] = useState<Record<string, string>>({});
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isAuthorized =
    (currentUser.role === "custodian" || currentUser.role === "admin") &&
    (!isSupabaseEnabled || isSupabaseAuthenticated);

  const analytics = useMemo(() => {
    const total = items.length;
    const foundTotal = items.filter((i) => i.type === "found").length;
    const lostTotal = items.filter((i) => i.type === "lost").length;
    const returnedTotal = items.filter((i) => i.status === "Returned").length;
    const recoveryRate =
      foundTotal > 0 ? Math.round((returnedTotal / foundTotal) * 100) : 0;

    const approvedClaims = claims.filter(
      (c) => c.status === "Approved for Handover"
    ).length;
    const claimToReturnRate =
      approvedClaims > 0
        ? Math.min(100, Math.round((returnedTotal / approvedClaims) * 100))
        : 0;

    const byCategory = ITEM_CATEGORIES.map((category) => {
      const catItems = items.filter((i) => i.category === category);
      const catReturned = catItems.filter((i) => i.status === "Returned").length;
      return {
        category,
        count: catItems.length,
        returned: catReturned,
        share: total > 0 ? Math.round((catItems.length / total) * 100) : 0,
      };
    }).sort((a, b) => b.count - a.count);

    const byZone = CAMPUS_ZONES.map((zone) => {
      const zoneCount = items.filter((i) => i.location === zone).length;
      return {
        zone,
        count: zoneCount,
        share: total > 0 ? Math.round((zoneCount / total) * 100) : 0,
      };
    })
      .filter((z) => z.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      total,
      foundTotal,
      lostTotal,
      returnedTotal,
      recoveryRate,
      approvedClaims,
      claimToReturnRate,
      byCategory,
      byZone,
    };
  }, [items, claims]);

  if (!isAuthorized) {
    return (
      <div className="min-h-screen forest-ledger-bg py-14 sm:py-20">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="rounded-2xl border border-[#E78368]/35 bg-[#1A3028]/95 p-6 text-center sm:p-8">
            <ShieldAlert className="mx-auto size-10 text-[#E78368]" />
            <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#F3EDE0]">
              Custodian &amp; Admin Access Only
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#B4BFB0]">
              {isSupabaseEnabled && !isSupabaseAuthenticated ? (
                <>
                  Sign in with an authorized RNSIT Custodian or Campus
                  Administrator account on the{" "}
                  <Link
                    to="/dashboard"
                    className="text-[#E78368] underline underline-offset-4"
                  >
                    Dashboard
                  </Link>{" "}
                  to review sealed evidence and confirm physical handovers.
                </>
              ) : (
                <>
                  You are currently signed in as{" "}
                  <strong className="text-[#F3EDE0]">
                    {currentUser.name} ({currentUser.role})
                  </strong>
                  . Sealed ownership evidence, handover confirmations, analytics,
                  and role assignments are restricted to RNSIT Custodians and
                  Campus Administrators.
                </>
              )}
            </p>
            {!isSupabaseEnabled && (
              <p className="mt-4 rounded-xl border border-[#F3EDE0]/14 bg-[#0E1D18] p-3 font-mono-code text-xs leading-relaxed text-[#9AA896]">
                Local Demo Tip: Open the top menu (or account switcher on
                desktop) and switch to{" "}
                <span className="text-[#E78368]">Ramesh Gowda (custodian)</span>{" "}
                or{" "}
                <span className="text-[#E78368]">
                  Prof. Meenakshi Nair (admin)
                </span>
                .
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const pendingClaims = claims.filter(
    (c) => c.status === "Submitted" || c.status === "Under Verification"
  );

  const awaitingPhysicalPickup = claims.filter((c) => {
    if (c.status !== "Approved for Handover") return false;
    const item = items.find((i) => i.id === c.itemId);
    return item && item.status !== "Returned";
  });

  const flaggedItems = items.filter((i) => i.suspiciousFlag?.flagged);

  return (
    <div className="min-h-screen forest-ledger-bg py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Operational Control · {currentUser.role.toUpperCase()}
              {!isSupabaseEnabled ? " · SAMPLE DEMO MODE" : ""}
            </p>
            <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl">
              Custodian &amp; Administration Desk
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#B4BFB0]">
              Verify private ownership evidence side-by-side and enforce the
              two-step Handover Rule: approval and physical return are recorded
              as distinct audited events.
            </p>
          </div>
          <Badge variant="cream" className="self-start">
            {isSupabaseEnabled ? "Found Recovery Rate" : "Demo Recovery Rate"}:{" "}
            {analytics.recoveryRate}%
          </Badge>
        </div>

        {feedback && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-[#E78368]/40 bg-[#0E1D18] px-4 py-3 text-sm text-[#F3EDE0]">
            <span className="leading-relaxed">{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="shrink-0 font-mono-code text-xs text-[#E78368] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Overview KPI Row */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-4 sm:p-5">
            <p className="font-mono-code text-[10px] uppercase text-[#9AA896] sm:text-[11px]">
              Pending Claims
            </p>
            <p className="mt-1.5 font-editorial text-3xl font-semibold text-[#E78368] sm:mt-2 sm:text-4xl">
              {pendingClaims.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-4 sm:p-5">
            <p className="font-mono-code text-[10px] uppercase text-[#9AA896] sm:text-[11px]">
              Awaiting Pickup
            </p>
            <p className="mt-1.5 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:mt-2 sm:text-4xl">
              {awaitingPhysicalPickup.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-4 sm:p-5">
            <p className="font-mono-code text-[10px] uppercase text-[#9AA896] sm:text-[11px]">
              Confirmed Returns
            </p>
            <p className="mt-1.5 font-editorial text-3xl font-semibold text-[#9AA896] sm:mt-2 sm:text-4xl">
              {analytics.returnedTotal}
            </p>
          </div>
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-4 sm:p-5">
            <p className="font-mono-code text-[10px] uppercase text-[#9AA896] sm:text-[11px]">
              Flagged Reports
            </p>
            <p className="mt-1.5 font-editorial text-3xl font-semibold text-[#F5C3B4] sm:mt-2 sm:text-4xl">
              {flaggedItems.length}
            </p>
          </div>
        </div>

        <Tabs defaultValue="verification">
          <TabsList>
            <TabsTrigger value="verification">
              Verification ({pendingClaims.length})
            </TabsTrigger>
            <TabsTrigger value="handover">
              Handover Desk ({awaitingPhysicalPickup.length})
            </TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="moderation">
              Moderation ({flaggedItems.length})
            </TabsTrigger>
            <TabsTrigger value="roles">Roles</TabsTrigger>
            <TabsTrigger value="audit">Audit ({auditLog.length})</TabsTrigger>
          </TabsList>

          {/* 1. CLAIM VERIFICATION QUEUE */}
          <TabsContent value="verification">
            {pendingClaims.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-8 text-center text-sm text-[#B4BFB0] sm:p-10">
                No pending ownership claims in the verification queue.
              </div>
            ) : (
              <div className="space-y-5 sm:space-y-6">
                {pendingClaims.map((claim) => {
                  const item = items.find((i) => i.id === claim.itemId);
                  const isBusy = busyId === claim.id;

                  return (
                    <div
                      key={claim.id}
                      className="rounded-2xl border border-[#F3EDE0]/16 bg-[#1A3028]/95 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-code text-xs text-[#E78368]">
                            {claim.id} ·{" "}
                            <Link
                              to={`/item/${claim.itemId}`}
                              className="underline hover:text-[#F3EDE0]"
                            >
                              Item {claim.itemId}
                            </Link>
                          </span>
                          <h3 className="font-editorial text-2xl font-semibold text-[#F3EDE0]">
                            {item?.title ?? claim.itemId}
                          </h3>
                          <p className="text-xs text-[#9AA896]">
                            Claimant: {claim.claimantName} ({claim.claimantEmail})
                          </p>
                        </div>
                        <Badge variant="warning">{claim.status}</Badge>
                      </div>

                      {/* Side-by-Side Sealed Proof Comparison */}
                      <div className="mt-5 grid gap-4 md:grid-cols-2">
                        <div className="rounded-xl border border-[#9AA896]/25 bg-[#0E1D18] p-4">
                          <p className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#9AA896]">
                            <Lock className="size-3 shrink-0" />
                            Sealed Finder/Custodian Record
                          </p>
                          <p className="mt-2 text-sm text-[#F3EDE0]">
                            {item?.privateDetails || "No private details recorded."}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#E78368]/35 bg-[#0E1D18] p-4">
                          <p className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#E78368]">
                            <ShieldCheck className="size-3 shrink-0" />
                            Claimant&apos;s Private Evidence
                          </p>
                          <p className="mt-2 text-sm text-[#F3EDE0]">
                            {claim.privateEvidence}
                          </p>
                          {claim.identifyingMarks && (
                            <p className="mt-2 text-xs text-[#B4BFB0]">
                              Extra marks: {claim.identifyingMarks}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <Input
                          value={
                            handoverDesks[claim.id] ??
                            item?.custodianHolder ??
                            "Main Gate Security Office"
                          }
                          onChange={(e) =>
                            setHandoverDesks((prev) => ({
                              ...prev,
                              [claim.id]: e.target.value,
                            }))
                          }
                          placeholder="Handover desk location"
                        />
                        <Input
                          value={reviewNotes[claim.id] ?? ""}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({
                              ...prev,
                              [claim.id]: e.target.value,
                            }))
                          }
                          placeholder="Verification note (logged in audit trail)"
                        />
                      </div>

                      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                        {claim.status === "Submitted" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            className="h-10 w-full sm:h-9 sm:w-auto"
                            onClick={async () => {
                              setBusyId(claim.id);
                              try {
                                const res = await markClaimUnderVerification(
                                  claim.id
                                );
                                setFeedback(
                                  res.ok
                                    ? `Moved ${claim.id} to Under Verification.`
                                    : res.error ?? "Failed to update claim."
                                );
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Start Verification
                          </Button>
                        )}
                        <Button
                          size="sm"
                          disabled={isBusy}
                          className="h-10 w-full sm:h-9 sm:w-auto"
                          onClick={async () => {
                            const desk =
                              handoverDesks[claim.id] ??
                              item?.custodianHolder ??
                              "Main Gate Security Office";
                            setBusyId(claim.id);
                            try {
                              const res = await approveClaimForHandover(
                                claim.id,
                                desk,
                                reviewNotes[claim.id] ?? ""
                              );
                              if (res.ok && res.pin) {
                                setFeedback(
                                  `Approved ${claim.id} for Handover at ${desk}. Server-issued Handover PIN: ${res.pin}. Item remains open until physical collection is confirmed.`
                                );
                              } else {
                                setFeedback(
                                  res.error ?? "Approval could not be completed."
                                );
                              }
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          {isBusy
                            ? "Processing…"
                            : "Approve for Handover (Issue PIN)"}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isBusy}
                          className="h-10 w-full sm:h-9 sm:w-auto"
                          onClick={async () => {
                            setBusyId(claim.id);
                            try {
                              const res = await rejectClaim(
                                claim.id,
                                reviewNotes[claim.id] ?? ""
                              );
                              setFeedback(
                                res.ok
                                  ? `Rejected ${claim.id}. Item ${claim.itemId} remains open for other valid claims.`
                                  : res.error ?? "Failed to reject claim."
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          Reject Claim
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* 2. PHYSICAL HANDOVER DESK */}
          <TabsContent value="handover">
            <div className="mb-4 rounded-xl border border-[#E78368]/30 bg-[#0E1D18] p-4 text-xs leading-relaxed text-[#D9D1C0]">
              <strong>Handover Rule (PRODUCT.md):</strong> Approved for Handover
              does <em>not</em> mean Returned. Verify the owner&apos;s 6-digit
              Handover PIN in person before confirming physical collection.
            </div>

            {awaitingPhysicalPickup.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-8 text-center text-sm text-[#B4BFB0] sm:p-10">
                No items currently waiting at the handover desk.
              </div>
            ) : (
              <div className="space-y-4">
                {awaitingPhysicalPickup.map((claim) => {
                  const item = items.find((i) => i.id === claim.itemId);
                  const isBusy = busyId === claim.id;

                  return (
                    <div
                      key={claim.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#F3EDE0]/16 bg-[#1A3028]/95 p-5 sm:p-6 md:flex-row md:items-center"
                    >
                      <div>
                        <p className="font-mono-code text-xs text-[#E78368]">
                          {claim.id} ·{" "}
                          <Link
                            to={`/item/${claim.itemId}`}
                            className="underline hover:text-[#F3EDE0]"
                          >
                            {claim.itemId}
                          </Link>{" "}
                          · Desk: {claim.handoverDesk}
                        </p>
                        <h3 className="mt-1 font-editorial text-2xl text-[#F3EDE0]">
                          {item?.title}
                        </h3>
                        <p className="text-xs text-[#B4BFB0]">
                          Owner: {claim.claimantName} · Expected PIN:{" "}
                          <span className="font-mono-code text-[#F3EDE0]">
                            {claim.handoverPin}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Input
                          inputMode="numeric"
                          value={pinInputs[claim.id] ?? ""}
                          onChange={(e) =>
                            setPinInputs((prev) => ({
                              ...prev,
                              [claim.id]: e.target.value,
                            }))
                          }
                          placeholder="Enter 6-digit PIN"
                          className="w-full font-mono-code sm:w-44"
                        />
                        <Button
                          disabled={isBusy}
                          className="h-11 w-full sm:h-10 sm:w-auto"
                          onClick={async () => {
                            setBusyId(claim.id);
                            try {
                              const res = await confirmPhysicalHandover(
                                claim.id,
                                pinInputs[claim.id] ?? ""
                              );
                              if (res.ok) {
                                setFeedback(
                                  `Physical handover confirmed for ${claim.itemId}. Status is now officially Returned and competing claims were resolved.`
                                );
                              } else {
                                setFeedback(res.error ?? "PIN mismatch.");
                              }
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          <KeyRound className="size-4" />
                          {isBusy ? "Verifying…" : "Confirm Physical Return"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* 3. RECOVERY ANALYTICS */}
          <TabsContent value="analytics">
            {!isSupabaseEnabled && (
              <div className="mb-5 rounded-xl border border-[#E78368]/30 bg-[#0E1D18] px-4 py-3 text-xs leading-relaxed text-[#F5C3B4]">
                <strong>Sample Demo Dataset:</strong> Figures below reflect
                local demonstration records only, not measured RNSIT campus
                statistics. Connect Supabase to track live campus metrics.
              </div>
            )}

            <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
              <div className="space-y-5 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:p-6 lg:col-span-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="size-4 text-[#E78368]" />
                  <h2 className="font-editorial text-2xl text-[#F3EDE0]">
                    Recovery &amp; Handover Funnel
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex justify-between gap-2 text-xs">
                      <span className="text-[#D9D1C0]">
                        Found Items Physically Returned ({analytics.returnedTotal} /{" "}
                        {analytics.foundTotal})
                      </span>
                      <span className="shrink-0 font-mono-code text-[#E78368]">
                        {analytics.recoveryRate}%
                      </span>
                    </div>
                    <Progress
                      value={analytics.recoveryRate}
                      label="Found item recovery rate"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex justify-between gap-2 text-xs">
                      <span className="text-[#D9D1C0]">
                        Approved Claims Completed at Desk ({analytics.returnedTotal} /{" "}
                        {analytics.approvedClaims})
                      </span>
                      <span className="shrink-0 font-mono-code text-[#9AA896]">
                        {analytics.claimToReturnRate}%
                      </span>
                    </div>
                    <Progress
                      value={analytics.claimToReturnRate}
                      indicatorClassName="bg-[#9AA896]"
                      label="Approved claim pickup completion rate"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl border border-[#F3EDE0]/10 bg-[#0E1D18]/80 p-3.5">
                      <p className="font-mono-code text-[10px] uppercase text-[#9AA896]">
                        Found Reports
                      </p>
                      <p className="mt-1 font-editorial text-3xl text-[#F3EDE0]">
                        {analytics.foundTotal}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#F3EDE0]/10 bg-[#0E1D18]/80 p-3.5">
                      <p className="font-mono-code text-[10px] uppercase text-[#9AA896]">
                        Lost Reports
                      </p>
                      <p className="mt-1 font-editorial text-3xl text-[#E78368]">
                        {analytics.lostTotal}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:p-6 lg:col-span-6">
                <h2 className="font-editorial text-2xl text-[#F3EDE0]">
                  Campus Zone Hotspots
                </h2>
                <p className="text-xs text-[#B4BFB0]">
                  Volume of reported items across RNSIT campus zones to guide QR
                  station poster placement.
                </p>

                <div className="space-y-3.5 pt-1">
                  {analytics.byZone.map((z) => (
                    <div key={z.zone}>
                      <div className="mb-1 flex justify-between gap-2 text-xs">
                        <span className="text-[#F3EDE0]">{z.zone}</span>
                        <span className="shrink-0 font-mono-code text-[#9AA896]">
                          {z.count} ({z.share}%)
                        </span>
                      </div>
                      <Progress
                        value={z.share}
                        indicatorClassName="bg-[#E78368]"
                        label={`${z.zone} share`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:p-6 lg:col-span-12">
                <h2 className="font-editorial text-2xl text-[#F3EDE0]">
                  Reports by Category
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {analytics.byCategory.map((c) => (
                    <div
                      key={c.category}
                      className="rounded-xl border border-[#F3EDE0]/10 bg-[#0E1D18]/75 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#F3EDE0]">
                          {c.category}
                        </span>
                        <span className="shrink-0 font-mono-code text-[#E78368]">
                          {c.count} logged
                        </span>
                      </div>
                      <Progress
                        value={c.share}
                        className="mt-2.5"
                        label={`${c.category} volume`}
                      />
                      <p className="mt-2 font-mono-code text-[10px] text-[#9AA896]">
                        {c.returned} physically returned
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* 4. MODERATION & SUSPICIOUS ACTIVITY */}
          <TabsContent value="moderation">
            {flaggedItems.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-8 text-center text-sm text-[#B4BFB0] sm:p-10">
                No flagged reports or suspicious activity alerts.
              </div>
            ) : (
              <div className="space-y-4">
                {flaggedItems.map((item) => {
                  const isBusy = busyId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E78368]/40 bg-[#1A3028]/90 p-5 md:flex-row md:items-center"
                    >
                      <div>
                        <p className="flex items-center gap-2 font-mono-code text-xs text-[#E78368]">
                          <AlertTriangle className="size-4 shrink-0" />
                          <Link
                            to={`/item/${item.id}`}
                            className="underline hover:text-[#F3EDE0]"
                          >
                            {item.id}
                          </Link>{" "}
                          · Flagged by {item.suspiciousFlag?.flaggedBy}
                        </p>
                        <h3 className="mt-1 font-editorial text-2xl text-[#F3EDE0]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm text-[#D9D1C0]">
                          Reason: {item.suspiciousFlag?.reason}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          className="h-10 w-full sm:h-9 sm:w-auto"
                          onClick={async () => {
                            setBusyId(item.id);
                            try {
                              const res = await clearSuspiciousFlag(item.id);
                              setFeedback(
                                res.ok
                                  ? `Cleared moderation flag on ${item.id}.`
                                  : res.error ?? "Unable to clear flag."
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          <CheckCircle2 className="size-3.5" />
                          Dismiss Flag
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isBusy}
                          className="h-10 w-full sm:h-9 sm:w-auto"
                          onClick={async () => {
                            setBusyId(item.id);
                            try {
                              const withdrawRes = await withdrawReport(item.id);
                              if (!withdrawRes.ok) {
                                setFeedback(
                                  withdrawRes.error ??
                                    "Could not close report."
                                );
                                return;
                              }
                              const clearRes = await clearSuspiciousFlag(
                                item.id
                              );
                              setFeedback(
                                clearRes.ok
                                  ? `Closed report ${item.id} and resolved moderation alert.`
                                  : clearRes.error ??
                                      `Closed ${item.id}, but flag could not be cleared.`
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          <Trash2 className="size-3.5" />
                          Close Listing
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* 5. CONTROLLED ROLE MANAGEMENT */}
          <TabsContent value="roles">
            <div className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <Users className="size-4 text-[#E78368]" />
                <h2 className="font-editorial text-2xl text-[#F3EDE0]">
                  Campus Role Governance
                </h2>
              </div>
              <p className="mb-5 text-xs text-[#B4BFB0]">
                Only Campus Administrators can assign Custodian or Admin roles.
                Self-assignment is disabled by policy.
              </p>

              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#F3EDE0]/10 bg-[#0E1D18]/80 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#F3EDE0]">{u.name}</p>
                      <p className="truncate font-mono-code text-xs text-[#9AA896]">
                        {u.email} · {u.usnOrDept}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        aria-label={`Role for ${u.name}`}
                        disabled={
                          currentUser.role !== "admin" ||
                          u.id === currentUser.id ||
                          busyId === u.id
                        }
                        value={u.role}
                        onChange={async (e) => {
                          const nextRole = e.target.value as UserRole;
                          setBusyId(u.id);
                          try {
                            const res = await assignUserRole(u.id, nextRole);
                            setFeedback(
                              res.ok
                                ? `Updated ${u.name} to role '${nextRole}'.`
                                : res.error ?? "Role update denied."
                            );
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="h-11 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#142620] px-3 font-mono-code text-sm text-[#F3EDE0] disabled:opacity-50 sm:h-9 sm:w-auto sm:text-xs"
                      >
                        <option value="student">student</option>
                        <option value="faculty">faculty</option>
                        <option value="custodian">custodian</option>
                        <option value="admin">admin</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* 6. IMMUTABLE AUDIT LOG */}
          <TabsContent value="audit">
            <div className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <ClipboardList className="size-4 text-[#E78368]" />
                <h2 className="font-editorial text-2xl text-[#F3EDE0]">
                  Auditable Action History
                </h2>
              </div>

              <div className="space-y-2.5">
                {auditLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#F3EDE0]/10 bg-[#0E1D18]/80 p-3.5 text-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-mono-code text-[11px] text-[#E78368]">
                        {entry.action}
                      </span>
                      <p className="mt-0.5 leading-relaxed text-[#F3EDE0]">
                        {entry.summary}
                      </p>
                    </div>
                    <div className="shrink-0 font-mono-code text-[10px] text-[#9AA896] sm:text-right">
                      <p>
                        {entry.actorName} ({entry.actorRole})
                      </p>
                      <p>{new Date(entry.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
