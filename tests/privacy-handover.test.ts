import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  applyClaimRejection,
  canViewPrivateProof,
  deriveSyncStatus,
  isAuthorizedBackendSession,
  isInstitutionalEmail,
  isStaffRole,
  projectPublicItem,
  resolveCompetingClaimsOnReturn,
  validateHandoverApproval,
  validatePhysicalHandover,
  validateRoleAssignment,
} from "@/lib/handoverLogic";
import { PUBLIC_ITEM_COLUMNS } from "@/lib/supabase";
import type { Claim, ItemReport, UserAccount } from "@/types/found";

const schemaSql = readFileSync(
  path.resolve(__dirname, "../supabase/schema.sql"),
  "utf8"
);

const studentActor: UserAccount = {
  id: "usr-student-1",
  name: "Ananya Rao",
  email: "ananya.rao@rnsit.ac.in",
  usnOrDept: "1RN24CS019",
  role: "student",
  verifiedEmail: true,
};

const otherStudent: UserAccount = {
  id: "usr-student-2",
  name: "Vikram Shenoy",
  email: "vikram.s@rnsit.ac.in",
  usnOrDept: "1RN24CS088",
  role: "student",
  verifiedEmail: true,
};

const custodianActor: UserAccount = {
  id: "usr-custodian-1",
  name: "Ramesh Gowda",
  email: "security.desk@rnsit.ac.in",
  usnOrDept: "Campus Security",
  role: "custodian",
  verifiedEmail: true,
};

const adminActor: UserAccount = {
  id: "usr-admin-1",
  name: "Prof. Meenakshi Nair",
  email: "admin.found@rnsit.ac.in",
  usnOrDept: "Campus Admin",
  role: "admin",
  verifiedEmail: true,
};

const supabaseAuthAdmin: UserAccount = {
  id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  name: "Prof. Meenakshi Nair",
  email: "admin@rnsit.ac.in",
  usnOrDept: "Campus Admin",
  role: "admin",
  verifiedEmail: true,
};

const baseFoundItem: ItemReport = {
  id: "FND-2041",
  type: "found",
  title: "Matte Black Wireless Earbuds",
  category: "Electronics",
  description: "Charging case left in quiet reading bay.",
  color: "Black",
  date: "2026-12-06",
  time: "10:15",
  location: "Central Library",
  locationDetail: "2nd Floor Bay 4",
  privateDetails: "Teal dot sticker inside lid; Bluetooth name AR-Buds.",
  status: "Reported",
  reporterId: custodianActor.id,
  reporterName: custodianActor.name,
  custodianHolder: "Central Library Counter",
  suspiciousFlag: {
    flagged: true,
    reason: "Internal moderation note",
    flaggedBy: "Ananya Rao",
    flaggedAt: "2026-12-06T12:00:00Z",
  },
  handoverRecord: {
    approvedClaimId: "CLM-901",
    approvedBy: custodianActor.name,
    approvedAt: "2026-12-06T13:00:00Z",
    handoverDesk: "Central Library Counter",
  },
  createdAt: "2026-12-06T10:30:00Z",
  updatedAt: "2026-12-06T11:15:00Z",
};

const baseClaim: Claim = {
  id: "CLM-901",
  itemId: "FND-2041",
  claimantId: studentActor.id,
  claimantName: studentActor.name,
  claimantEmail: studentActor.email,
  privateEvidence: "Teal dot sticker inside lid.",
  identifyingMarks: "Scuff on left earbud.",
  status: "Submitted",
  createdAt: "2026-12-06T12:05:00Z",
  updatedAt: "2026-12-06T12:05:00Z",
};

describe("Phase 1 — Privacy, Auth & Sync Status Contracts", () => {
  it("public item projection strips private proof, reporter PII, custodian info, flags, and handover metadata", () => {
    const projected = projectPublicItem(baseFoundItem) as unknown as Record<
      string,
      unknown
    >;

    expect(projected.id).toBe("FND-2041");
    expect(projected.title).toBe("Matte Black Wireless Earbuds");
    expect(projected.privateDetails).toBeUndefined();
    expect(projected.reporterId).toBeUndefined();
    expect(projected.reporterName).toBeUndefined();
    expect(projected.custodianHolder).toBeUndefined();
    expect(projected.suspiciousFlag).toBeUndefined();
    expect(projected.handoverRecord).toBeUndefined();
  });

  it("PUBLIC_ITEM_COLUMNS never selects internal or private fields", () => {
    const cols = PUBLIC_ITEM_COLUMNS.split(",").map((c) => c.trim());
    expect(cols).not.toContain("*");
    expect(cols).not.toContain("private_details");
    expect(cols).not.toContain("reporter_id");
    expect(cols).not.toContain("reporter_name");
    expect(cols).not.toContain("custodian_holder");
    expect(cols).not.toContain("suspicious_flag");
    expect(cols).not.toContain("handover_record");
  });

  it("public users and unrelated students cannot view sealed private ownership proof", () => {
    expect(canViewPrivateProof(null, baseFoundItem)).toBe(false);
    expect(canViewPrivateProof(studentActor, baseFoundItem)).toBe(false);
    expect(canViewPrivateProof(custodianActor, baseFoundItem)).toBe(true);
    expect(canViewPrivateProof(adminActor, baseFoundItem)).toBe(true);
  });

  it("students cannot access custodian-only actions or assign themselves privileged roles", () => {
    expect(isStaffRole(studentActor.role)).toBe(false);
    expect(isStaffRole(custodianActor.role)).toBe(true);
    expect(isStaffRole(adminActor.role)).toBe(true);

    expect(validateRoleAssignment(studentActor, studentActor.id).ok).toBe(false);
    expect(validateRoleAssignment(custodianActor, studentActor.id).ok).toBe(false);
    expect(validateRoleAssignment(adminActor, adminActor.id).ok).toBe(false);
    expect(validateRoleAssignment(adminActor, studentActor.id).ok).toBe(true);
  });

  it("local demo users cannot be mistaken for authenticated Supabase backend users", () => {
    expect(
      isAuthorizedBackendSession({
        isSupabaseEnabled: true,
        isSupabaseAuthenticated: false,
        actor: adminActor,
      })
    ).toBe(false);

    expect(
      isAuthorizedBackendSession({
        isSupabaseEnabled: true,
        isSupabaseAuthenticated: true,
        actor: adminActor,
      })
    ).toBe(false);

    expect(
      isAuthorizedBackendSession({
        isSupabaseEnabled: true,
        isSupabaseAuthenticated: true,
        actor: { id: "guest-public", role: "student" },
      })
    ).toBe(false);

    expect(
      isAuthorizedBackendSession({
        isSupabaseEnabled: true,
        isSupabaseAuthenticated: true,
        actor: supabaseAuthAdmin,
      })
    ).toBe(true);
  });

  it("enforces @rnsit.ac.in institutional email addresses on registration", () => {
    expect(isInstitutionalEmail("ananya.rao@rnsit.ac.in")).toBe(true);
    expect(isInstitutionalEmail("1RN24CS019@RNSIT.AC.IN")).toBe(true);
    expect(isInstitutionalEmail("student@gmail.com")).toBe(false);
    expect(isInstitutionalEmail("fake@rnsit.ac.in.evil.com")).toBe(false);
    expect(isInstitutionalEmail("@rnsit.ac.in")).toBe(false);
  });

  it("only reports Live after BOTH database sync AND Realtime SUBSCRIBED confirm", () => {
    expect(
      deriveSyncStatus({
        isSupabaseConfigured: false,
        dbSyncState: "idle",
        realtimeState: "idle",
      })
    ).toBe("local");

    // DB read succeeded, but Realtime has not confirmed SUBSCRIBED yet -> NOT "live"
    expect(
      deriveSyncStatus({
        isSupabaseConfigured: true,
        dbSyncState: "synced",
        realtimeState: "connecting",
      })
    ).toBe("connecting");

    // Both DB read AND Realtime SUBSCRIBED confirmed -> "live"
    expect(
      deriveSyncStatus({
        isSupabaseConfigured: true,
        dbSyncState: "synced",
        realtimeState: "subscribed",
      })
    ).toBe("live");

    // Realtime disconnected even if DB reads worked -> "degraded"
    expect(
      deriveSyncStatus({
        isSupabaseConfigured: true,
        dbSyncState: "synced",
        realtimeState: "disconnected",
      })
    ).toBe("degraded");

    // DB query failed even if Realtime subscribed -> "degraded"
    expect(
      deriveSyncStatus({
        isSupabaseConfigured: true,
        dbSyncState: "error",
        realtimeState: "subscribed",
      })
    ).toBe("degraded");
  });
});

describe("Phase 2 — Two-Step Handover Integrity", () => {
  it("blocks non-staff from approving a handover", () => {
    const res = validateHandoverApproval({
      actor: studentActor,
      claim: baseClaim,
      item: baseFoundItem,
      allClaimsForItem: [baseClaim],
    });
    expect(res.ok).toBe(false);
  });

  it("a rejected claim does NOT close the item report and clears unreturned handover approval", () => {
    const approvedClaim: Claim = {
      ...baseClaim,
      status: "Approved for Handover",
      handoverPin: "654321",
    };
    const { updatedClaims, updatedItems } = applyClaimRejection({
      claims: [approvedClaim],
      items: [baseFoundItem],
      claimId: approvedClaim.id,
      reviewerName: custodianActor.name,
      reviewNote: "Evidence did not match.",
      nowIso: "2026-12-09T10:00:00Z",
    });

    expect(updatedClaims[0].status).toBe("Rejected");
    expect(updatedClaims[0].handoverPin).toBeUndefined();
    expect(updatedItems[0].status).toBe("Reported");
    expect(updatedItems[0].handoverRecord).toBeUndefined();
  });

  it("allows only ONE active Approved for Handover claim per item", () => {
    const alreadyApproved: Claim = {
      ...baseClaim,
      id: "CLM-901",
      status: "Approved for Handover",
      handoverPin: "123456",
    };
    const competingClaim: Claim = {
      ...baseClaim,
      id: "CLM-902",
      claimantId: otherStudent.id,
      status: "Submitted",
    };

    const res = validateHandoverApproval({
      actor: custodianActor,
      claim: competingClaim,
      item: { ...baseFoundItem, status: "Reported" },
      allClaimsForItem: [alreadyApproved, competingClaim],
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("CLM-901");
    }
  });

  it("blocks approving a claim on an item that is already Returned", () => {
    const res = validateHandoverApproval({
      actor: custodianActor,
      claim: baseClaim,
      item: { ...baseFoundItem, status: "Returned" },
      allClaimsForItem: [baseClaim],
    });
    expect(res.ok).toBe(false);
  });

  it("requires a claim to be Approved for Handover before physical confirmation", () => {
    const res = validatePhysicalHandover({
      actor: custodianActor,
      claim: baseClaim,
      item: baseFoundItem,
      enteredPin: "123456",
    });
    expect(res.ok).toBe(false);
  });

  it("rejects an incorrect PIN and does not return the item", () => {
    const approvedClaim: Claim = {
      ...baseClaim,
      status: "Approved for Handover",
      handoverPin: "654321",
    };
    const res = validatePhysicalHandover({
      actor: custodianActor,
      claim: approvedClaim,
      item: baseFoundItem,
      enteredPin: "000000",
    });
    expect(res.ok).toBe(false);
  });

  it("accepts a valid PIN on the active approved claim for an open item", () => {
    const approvedClaim: Claim = {
      ...baseClaim,
      status: "Approved for Handover",
      handoverPin: "654321",
    };
    const res = validatePhysicalHandover({
      actor: custodianActor,
      claim: approvedClaim,
      item: baseFoundItem,
      enteredPin: "654321",
    });
    expect(res.ok).toBe(true);
  });

  it("prevents a second claim from completing handover after item is Returned or superseded", () => {
    const secondClaim: Claim = {
      ...baseClaim,
      id: "CLM-902",
      claimantId: otherStudent.id,
      status: "Approved for Handover",
      handoverPin: "999888",
    };

    const returnedRes = validatePhysicalHandover({
      actor: custodianActor,
      claim: secondClaim,
      item: { ...baseFoundItem, status: "Returned" },
      enteredPin: "999888",
    });
    expect(returnedRes.ok).toBe(false);

    const mismatchRes = validatePhysicalHandover({
      actor: custodianActor,
      claim: secondClaim,
      item: baseFoundItem,
      enteredPin: "999888",
    });
    expect(mismatchRes.ok).toBe(false);
  });

  it("invalidates competing claims when physical return succeeds", () => {
    const winning: Claim = {
      ...baseClaim,
      id: "CLM-901",
      status: "Approved for Handover",
      handoverPin: "654321",
    };
    const competingSubmitted: Claim = {
      ...baseClaim,
      id: "CLM-902",
      claimantId: otherStudent.id,
      status: "Submitted",
    };
    const otherItemClaim: Claim = {
      ...baseClaim,
      id: "CLM-999",
      itemId: "FND-9999",
      status: "Submitted",
    };

    const { updatedClaims, closedClaimants } = resolveCompetingClaimsOnReturn(
      [winning, competingSubmitted, otherItemClaim],
      "CLM-901",
      "FND-2041",
      custodianActor.name,
      "2026-12-09T09:00:00Z"
    );

    expect(closedClaimants).toEqual([
      { claimId: "CLM-902", claimantId: otherStudent.id },
    ]);
    expect(updatedClaims.find((c) => c.id === "CLM-901")?.status).toBe(
      "Approved for Handover"
    );
    expect(updatedClaims.find((c) => c.id === "CLM-902")?.status).toBe(
      "Rejected"
    );
    expect(updatedClaims.find((c) => c.id === "CLM-999")?.status).toBe(
      "Submitted"
    );
  });
});

describe("Database Schema Security, Realtime & Storage Guardrails (supabase/schema.sql)", () => {
  it("defines public_items view and zero-PII public_item_events Realtime feed", () => {
    expect(schemaSql).toContain("CREATE OR REPLACE VIEW public.public_items AS");
    expect(schemaSql).toContain("CREATE TABLE IF NOT EXISTS public.public_item_events");
    expect(schemaSql).toContain("trg_emit_public_item_event");
    expect(schemaSql).toContain("ADD TABLE public.public_item_events");
    expect(schemaSql).toContain("REVOKE ALL ON public.items FROM anon;");
  });

  it("enforces @rnsit.ac.in institutional email restriction in profiles and handle_new_user()", () => {
    expect(schemaSql).toContain("CHECK (lower(email) LIKE '%@rnsit.ac.in')");
    expect(schemaSql).toContain(
      "Registration is restricted to institutional @rnsit.ac.in email addresses."
    );
  });

  it("enforces single active approved claim per item via partial unique index", () => {
    expect(schemaSql).toContain("uq_claims_one_active_approved_per_item");
    expect(schemaSql).toContain("WHERE status = 'Approved for Handover'");
  });

  it("blocks direct status='Returned' updates outside confirm_physical_handover() via trigger", () => {
    expect(schemaSql).toContain("trg_enforce_handover_and_item_guards");
    expect(schemaSql).toContain(
      "current_setting('app.handover_rpc', true) IS DISTINCT FROM 'confirmed'"
    );
  });

  it("removes direct client INSERT policy on audit_log and clears photo_url on withdraw", () => {
    expect(schemaSql).toContain(
      'DROP POLICY IF EXISTS "audit_insert_authenticated_actor" ON public.audit_log;'
    );
    expect(schemaSql).toContain("NEW.email_confirmed_at IS NOT NULL");
    expect(schemaSql).toContain("removed_photo_url");
  });

  it("blocks Base64 data URIs in items.photo_url and configures item-photos Storage bucket", () => {
    expect(schemaSql).toContain("photo_url !~* '^data:'");
    expect(schemaSql).toContain("'item-photos'");
    expect(schemaSql).toContain("3145728");
  });
});
