import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFound } from "@/context/FoundContext";
import type { UserRole } from "@/types/found";

export default function AdminDeskPage() {
  const {
    currentUser,
    users,
    items,
    claims,
    auditLog,
    markClaimUnderVerification,
    approveClaimForHandover,
    rejectClaim,
    confirmPhysicalHandover,
    assignUserRole,
  } = useFound();

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [handoverDesks, setHandoverDesks] = useState<Record<string, string>>({});
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const isAuthorized =
    currentUser.role === "custodian" || currentUser.role === "admin";

  if (!isAuthorized) {
    return (
      <div className="min-h-screen forest-ledger-bg py-20">
        <div className="mx-auto max-w-xl px-6">
          <div className="rounded-2xl border border-[#E78368]/35 bg-[#1A3028]/95 p-8 text-center">
            <ShieldAlert className="mx-auto size-10 text-[#E78368]" />
            <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#F3EDE0]">
              Custodian &amp; Admin Access Only
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#B4BFB0]">
              You are currently signed in as{" "}
              <strong className="text-[#F3EDE0]">
                {currentUser.name} ({currentUser.role})
              </strong>
              . Sealed ownership evidence, handover confirmations, and role
              assignments are restricted to RNSIT Custodians and Campus
              Administrators.
            </p>
            <p className="mt-4 rounded-xl border border-[#F3EDE0]/14 bg-[#0E1D18] p-3 font-mono-code text-xs text-[#9AA896]">
              Demo Tip: Use the account switcher in the top bar to switch to{" "}
              <span className="text-[#E78368]">Ramesh Gowda (custodian)</span>{" "}
              or{" "}
              <span className="text-[#E78368]">
                Prof. Meenakshi Nair (admin)
              </span>
              .
            </p>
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
  const returnedCount = items.filter((i) => i.status === "Returned").length;
  const recoveryRate =
    items.length > 0 ? Math.round((returnedCount / items.length) * 100) : 0;

  return (
    <div className="min-h-screen forest-ledger-bg py-12">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Operational Control · {currentUser.role.toUpperCase()}
            </p>
            <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#F3EDE0] sm:text-5xl">
              Custodian &amp; Administration Desk
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#B4BFB0]">
              Verify private ownership evidence side-by-side and enforce the
              two-step Handover Rule: approval and physical return are recorded
              as distinct audited events.
            </p>
          </div>
          <Badge variant="cream">Recovery Rate: {recoveryRate}%</Badge>
        </div>

        {feedback && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-[#E78368]/40 bg-[#0E1D18] px-4 py-3 text-sm text-[#F3EDE0]">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-mono-code text-xs text-[#E78368] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Overview KPI Row */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-5">
            <p className="font-mono-code text-[11px] uppercase text-[#9AA896]">
              Pending Claims
            </p>
            <p className="mt-2 font-editorial text-4xl font-semibold text-[#E78368]">
              {pendingClaims.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-5">
            <p className="font-mono-code text-[11px] uppercase text-[#9AA896]">
              Awaiting Physical Pickup
            </p>
            <p className="mt-2 font-editorial text-4xl font-semibold text-[#F3EDE0]">
              {awaitingPhysicalPickup.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-5">
            <p className="font-mono-code text-[11px] uppercase text-[#9AA896]">
              Confirmed Returns
            </p>
            <p className="mt-2 font-editorial text-4xl font-semibold text-[#9AA896]">
              {returnedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/90 p-5">
            <p className="font-mono-code text-[11px] uppercase text-[#9AA896]">
              Flagged Reports
            </p>
            <p className="mt-2 font-editorial text-4xl font-semibold text-[#F5C3B4]">
              {flaggedItems.length}
            </p>
          </div>
        </div>

        <Tabs defaultValue="verification">
          <TabsList>
            <TabsTrigger value="verification">
              Claim Verification ({pendingClaims.length})
            </TabsTrigger>
            <TabsTrigger value="handover">
              Physical Handover Desk ({awaitingPhysicalPickup.length})
            </TabsTrigger>
            <TabsTrigger value="moderation">
              Moderation ({flaggedItems.length})
            </TabsTrigger>
            <TabsTrigger value="roles">Roles &amp; Access</TabsTrigger>
            <TabsTrigger value="audit">
              Audit Trail ({auditLog.length})
            </TabsTrigger>
          </TabsList>

          {/* 1. CLAIM VERIFICATION QUEUE */}
          <TabsContent value="verification">
            {pendingClaims.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-10 text-center text-sm text-[#B4BFB0]">
                No pending ownership claims in the verification queue.
              </div>
            ) : (
              <div className="space-y-6">
                {pendingClaims.map((claim) => {
                  const item = items.find((i) => i.id === claim.itemId);
                  return (
                    <div
                      key={claim.id}
                      className="rounded-2xl border border-[#F3EDE0]/16 bg-[#1A3028]/95 p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-code text-xs text-[#E78368]">
                            {claim.id} · Item {claim.itemId}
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
                            <Lock className="size-3" />
                            Sealed Finder/Custodian Record
                          </p>
                          <p className="mt-2 text-sm text-[#F3EDE0]">
                            {item?.privateDetails || "No private details recorded."}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#E78368]/35 bg-[#0E1D18] p-4">
                          <p className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#E78368]">
                            <ShieldCheck className="size-3" />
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

                      <div className="mt-4 flex flex-wrap gap-2.5">
                        {claim.status === "Submitted" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              markClaimUnderVerification(claim.id);
                              setFeedback(
                                `Moved ${claim.id} to Under Verification.`
                              );
                            }}
                          >
                            Start Verification
                          </Button>
                        )}
                        <Button
                          size="sm"
                          onClick={() => {
                            const desk =
                              handoverDesks[claim.id] ??
                              item?.custodianHolder ??
                              "Main Gate Security Office";
                            const res = approveClaimForHandover(
                              claim.id,
                              desk,
                              reviewNotes[claim.id] ?? ""
                            );
                            if (res.ok) {
                              setFeedback(
                                `Approved ${claim.id} for Handover at ${desk}. Handover PIN ${res.pin} issued. Item remains open until physical collection is confirmed.`
                              );
                            } else if (res.error) {
                              setFeedback(res.error);
                            }
                          }}
                        >
                          Approve for Handover (Issue PIN)
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            rejectClaim(claim.id, reviewNotes[claim.id] ?? "");
                            setFeedback(
                              `Rejected ${claim.id}. Item ${claim.itemId} remains open for other valid claims.`
                            );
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

          {/* 2. PHYSICAL HANDOVER DESK (ENFORCING THE HANDOVER RULE) */}
          <TabsContent value="handover">
            <div className="mb-4 rounded-xl border border-[#E78368]/30 bg-[#0E1D18] p-4 text-xs text-[#D9D1C0]">
              <strong>Handover Rule (PRODUCT.md):</strong> Approved for Handover
              does <em>not</em> mean Returned. Verify the owner&apos;s 6-digit
              Handover PIN in person before confirming physical collection.
            </div>

            {awaitingPhysicalPickup.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-10 text-center text-sm text-[#B4BFB0]">
                No items currently waiting at the handover desk.
              </div>
            ) : (
              <div className="space-y-4">
                {awaitingPhysicalPickup.map((claim) => {
                  const item = items.find((i) => i.id === claim.itemId);
                  return (
                    <div
                      key={claim.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#F3EDE0]/16 bg-[#1A3028]/95 p-6 md:flex-row md:items-center"
                    >
                      <div>
                        <p className="font-mono-code text-xs text-[#E78368]">
                          {claim.id} · {claim.itemId} · Desk:{" "}
                          {claim.handoverDesk}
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

                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          value={pinInputs[claim.id] ?? ""}
                          onChange={(e) =>
                            setPinInputs((prev) => ({
                              ...prev,
                              [claim.id]: e.target.value,
                            }))
                          }
                          placeholder="Enter 6-digit PIN"
                          className="w-40 font-mono-code"
                        />
                        <Button
                          onClick={() => {
                            const res = confirmPhysicalHandover(
                              claim.id,
                              pinInputs[claim.id] ?? ""
                            );
                            if (res.ok) {
                              setFeedback(
                                `Physical handover confirmed for ${claim.itemId}. Status is now officially Returned.`
                              );
                            } else {
                              setFeedback(res.error ?? "PIN mismatch.");
                            }
                          }}
                        >
                          <KeyRound className="size-4" />
                          Confirm Physical Return
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* 3. MODERATION & SUSPICIOUS ACTIVITY */}
          <TabsContent value="moderation">
            {flaggedItems.length === 0 ? (
              <div className="rounded-2xl border border-[#F3EDE0]/12 bg-[#1A3028]/60 p-10 text-center text-sm text-[#B4BFB0]">
                No flagged reports or suspicious activity alerts.
              </div>
            ) : (
              <div className="space-y-4">
                {flaggedItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#E78368]/40 bg-[#1A3028]/90 p-5"
                  >
                    <p className="flex items-center gap-2 font-mono-code text-xs text-[#E78368]">
                      <AlertTriangle className="size-4" />
                      {item.id} · Flagged by {item.suspiciousFlag?.flaggedBy}
                    </p>
                    <h3 className="mt-1 font-editorial text-2xl text-[#F3EDE0]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#D9D1C0]">
                      Reason: {item.suspiciousFlag?.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* 4. CONTROLLED ROLE MANAGEMENT */}
          <TabsContent value="roles">
            <div className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-6">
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
                    <div>
                      <p className="font-medium text-[#F3EDE0]">{u.name}</p>
                      <p className="font-mono-code text-xs text-[#9AA896]">
                        {u.email} · {u.usnOrDept}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        aria-label={`Role for ${u.name}`}
                        disabled={
                          currentUser.role !== "admin" ||
                          u.id === currentUser.id
                        }
                        value={u.role}
                        onChange={(e) => {
                          const res = assignUserRole(
                            u.id,
                            e.target.value as UserRole
                          );
                          setFeedback(
                            res.ok
                              ? `Updated ${u.name} to role '${e.target.value}'.`
                              : res.error ?? "Role update denied."
                          );
                        }}
                        className="h-9 rounded-lg border border-[#F3EDE0]/18 bg-[#142620] px-3 font-mono-code text-xs text-[#F3EDE0] disabled:opacity-50"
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

          {/* 5. IMMUTABLE AUDIT LOG */}
          <TabsContent value="audit">
            <div className="rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-6">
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
                      <p className="mt-0.5 text-[#F3EDE0]">{entry.summary}</p>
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
