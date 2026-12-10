import type { Claim, ItemReport, UserAccount, UserRole } from "@/types/found";

/**
 * Public-safe projection of an ItemReport for unauthenticated or non-owner views.
 * Guarantees privateDetails, reporterId, reporterName, suspiciousFlag,
 * custodianHolder, and handoverRecord are never exposed publicly.
 */
export interface PublicItemProjection {
  id: string;
  type: ItemReport["type"];
  title: string;
  category: ItemReport["category"];
  description: string;
  color: string;
  date: string;
  time: string;
  location: ItemReport["location"];
  locationDetail: string;
  photoUrl?: string;
  status: ItemReport["status"];
  createdAt: string;
  updatedAt: string;
}

export type DbSyncState = "idle" | "connecting" | "synced" | "error";
export type RealtimeState = "idle" | "connecting" | "subscribed" | "disconnected";
export type DerivedSyncStatus = "local" | "connecting" | "live" | "degraded";

export const INSTITUTIONAL_EMAIL_DOMAIN = "@rnsit.ac.in";

/**
 * Enforces RNSIT institutional email domain for new account registrations.
 */
export function isInstitutionalEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return /^[^\s@]+@rnsit\.ac\.in$/i.test(clean);
}

/**
 * Separates database query sync state from Realtime WebSocket subscription state.
 * Only reports `"live"` after BOTH database reads succeed AND Realtime confirms `SUBSCRIBED`.
 */
export function deriveSyncStatus(params: {
  isSupabaseConfigured: boolean;
  dbSyncState: DbSyncState;
  realtimeState: RealtimeState;
}): DerivedSyncStatus {
  if (!params.isSupabaseConfigured) return "local";
  if (params.dbSyncState === "error" || params.realtimeState === "disconnected") {
    return "degraded";
  }
  if (
    params.dbSyncState === "synced" &&
    params.realtimeState === "subscribed"
  ) {
    return "live";
  }
  return "connecting";
}

export function projectPublicItem(item: ItemReport): PublicItemProjection {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    category: item.category,
    description: item.description,
    color: item.color,
    date: item.date,
    time: item.time,
    location: item.location,
    locationDetail: item.locationDetail,
    photoUrl: item.photoUrl,
    status: item.status,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export function isStaffRole(role: UserRole): boolean {
  return role === "custodian" || role === "admin";
}

export function canViewPrivateProof(
  actor: Pick<UserAccount, "id" | "role"> | null,
  item: Pick<ItemReport, "reporterId">
): boolean {
  if (!actor) return false;
  if (isStaffRole(actor.role)) return true;
  return Boolean(actor.id && item.reporterId && actor.id === item.reporterId);
}

/**
 * Ensures local demo users can NEVER be mistaken for authenticated Supabase users.
 */
export function isAuthorizedBackendSession(params: {
  isSupabaseEnabled: boolean;
  isSupabaseAuthenticated: boolean;
  actor: Pick<UserAccount, "id" | "role"> | null;
}): boolean {
  if (!params.actor) return false;
  if (params.isSupabaseEnabled) {
    return (
      params.isSupabaseAuthenticated &&
      !params.actor.id.startsWith("usr-") &&
      params.actor.id !== "guest-public"
    );
  }
  return true;
}

export function validateRoleAssignment(
  actor: Pick<UserAccount, "id" | "role"> | null,
  targetUserId: string
): { ok: true } | { ok: false; error: string } {
  if (!actor || actor.role !== "admin") {
    return {
      ok: false,
      error: "Only Campus Administrators can assign roles.",
    };
  }
  if (targetUserId === actor.id) {
    return {
      ok: false,
      error: "Administrators cannot self-modify their own role.",
    };
  }
  return { ok: true };
}

export function validateHandoverApproval(params: {
  actor: Pick<UserAccount, "id" | "role"> | null;
  claim: Claim | undefined;
  item: ItemReport | undefined;
  allClaimsForItem: Claim[];
}): { ok: true } | { ok: false; error: string } {
  const { actor, claim, item, allClaimsForItem } = params;

  if (!actor || !isStaffRole(actor.role)) {
    return {
      ok: false,
      error: "Only Custodians or Administrators can approve handovers.",
    };
  }
  if (!claim) {
    return { ok: false, error: "Claim not found." };
  }
  if (!item) {
    return { ok: false, error: "Associated item report not found." };
  }
  if (item.type !== "found") {
    return {
      ok: false,
      error: "Handover approval applies only to found items.",
    };
  }
  if (item.status === "Returned" || item.status === "Closed/Withdrawn") {
    return {
      ok: false,
      error: `Item ${item.id} is already ${item.status} and cannot accept handover approvals.`,
    };
  }
  if (claim.status !== "Submitted" && claim.status !== "Under Verification") {
    return { ok: false, error: "Claim is already finalized." };
  }

  const existingApproved = allClaimsForItem.find(
    (c) => c.status === "Approved for Handover" && c.id !== claim.id
  );
  if (existingApproved) {
    return {
      ok: false,
      error: `Another claim (${existingApproved.id}) is already Approved for Handover on item ${item.id}. Reject or complete it first.`,
    };
  }

  return { ok: true };
}

export function validatePhysicalHandover(params: {
  actor: Pick<UserAccount, "id" | "role"> | null;
  claim: Claim | undefined;
  item: ItemReport | undefined;
  enteredPin: string;
}): { ok: true } | { ok: false; error: string } {
  const { actor, claim, item, enteredPin } = params;

  if (!actor || !isStaffRole(actor.role)) {
    return {
      ok: false,
      error: "Unauthorized: custodian or admin role required.",
    };
  }
  if (!claim || claim.status !== "Approved for Handover") {
    return { ok: false, error: "Claim must be Approved for Handover first." };
  }
  if (!item) {
    return { ok: false, error: "Associated item report not found." };
  }
  if (item.status === "Returned") {
    return {
      ok: false,
      error: `Item ${item.id} has already been physically returned.`,
    };
  }
  if (item.status === "Closed/Withdrawn") {
    return {
      ok: false,
      error: `Item ${item.id} is closed/withdrawn and cannot be handed over.`,
    };
  }
  if (item.handoverRecord?.approvedClaimId !== claim.id) {
    return {
      ok: false,
      error: "This claim is no longer the item's active approved handover claim.",
    };
  }
  if (!claim.handoverPin || enteredPin.trim() !== claim.handoverPin) {
    return {
      ok: false,
      error: "Handover PIN does not match. Physical collection not confirmed.",
    };
  }

  return { ok: true };
}

/**
 * Pure helper implementing PRODUCT.md rule:
 * A rejected claim NEVER automatically closes the item report.
 */
export function applyClaimRejection(params: {
  claims: Claim[];
  items: ItemReport[];
  claimId: string;
  reviewerName: string;
  reviewNote: string;
  nowIso: string;
}): { updatedClaims: Claim[]; updatedItems: ItemReport[] } {
  const { claims, items, claimId, reviewerName, reviewNote, nowIso } = params;
  const target = claims.find((c) => c.id === claimId);
  if (!target) {
    return { updatedClaims: claims, updatedItems: items };
  }

  const updatedClaims = claims.map((c) =>
    c.id === claimId
      ? {
          ...c,
          status: "Rejected" as const,
          handoverPin: undefined,
          reviewedBy: reviewerName,
          reviewNote:
            reviewNote.trim() ||
            "Provided details did not match sealed ownership evidence.",
          updatedAt: nowIso,
        }
      : c
  );

  const updatedItems = items.map((item) =>
    item.id === target.itemId &&
    item.handoverRecord?.approvedClaimId === claimId &&
    !item.handoverRecord.returnedAt
      ? { ...item, handoverRecord: undefined, updatedAt: nowIso }
      : item
  );

  return { updatedClaims, updatedItems };
}

/**
 * Pure helper that resolves competing claims once a winning claim physically returns an item.
 */
export function resolveCompetingClaimsOnReturn(
  claims: Claim[],
  winningClaimId: string,
  itemId: string,
  reviewerName: string,
  nowIso: string
): {
  updatedClaims: Claim[];
  closedClaimants: Array<{ claimId: string; claimantId: string }>;
} {
  const closedClaimants: Array<{ claimId: string; claimantId: string }> = [];

  const updatedClaims = claims.map((c) => {
    if (
      c.itemId === itemId &&
      c.id !== winningClaimId &&
      (c.status === "Submitted" ||
        c.status === "Under Verification" ||
        c.status === "Approved for Handover")
    ) {
      closedClaimants.push({ claimId: c.id, claimantId: c.claimantId });
      return {
        ...c,
        status: "Rejected" as const,
        handoverPin: undefined,
        reviewedBy: reviewerName,
        reviewNote:
          "Closed automatically: item was physically returned to the verified owner.",
        updatedAt: nowIso,
      };
    }
    return c;
  });

  return { updatedClaims, closedClaimants };
}
