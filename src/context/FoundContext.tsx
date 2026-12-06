import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type {
  AuditEntry,
  CampusZone,
  Claim,
  ItemCategory,
  ItemReport,
  NotificationItem,
  ReportType,
  UserAccount,
  UserRole,
} from "@/types/found";
import { computePotentialMatches } from "@/lib/matching";

const STORAGE_KEY = "found_rnsit_state_v1";

interface PersistedState {
  users: UserAccount[];
  currentUserId: string;
  items: ItemReport[];
  claims: Claim[];
  auditLog: AuditEntry[];
  notifications: NotificationItem[];
}

const INITIAL_USERS: UserAccount[] = [
  {
    id: "usr-student-1",
    name: "Ananya Rao",
    email: "ananya.rao@rnsit.ac.in",
    usnOrDept: "1RN24CS019 · CSE",
    role: "student",
    verifiedEmail: true,
  },
  {
    id: "usr-faculty-1",
    name: "Dr. Karthik Hegde",
    email: "karthik.hegde@rnsit.ac.in",
    usnOrDept: "Faculty · CSE Dept",
    role: "faculty",
    verifiedEmail: true,
  },
  {
    id: "usr-custodian-1",
    name: "Ramesh Gowda",
    email: "security.desk@rnsit.ac.in",
    usnOrDept: "Campus Security · Main Gate",
    role: "custodian",
    verifiedEmail: true,
  },
  {
    id: "usr-admin-1",
    name: "Prof. Meenakshi Nair",
    email: "admin.found@rnsit.ac.in",
    usnOrDept: "Campus Administration",
    role: "admin",
    verifiedEmail: true,
  },
];

const INITIAL_ITEMS: ItemReport[] = [
  {
    id: "FND-2041",
    type: "found",
    title: "Matte Black Wireless Earbuds",
    category: "Electronics",
    description:
      "Charging case with both buds left on the quiet reading desk near window bay 4.",
    color: "Black",
    date: "2026-12-06",
    time: "10:15",
    location: "Central Library",
    locationDetail: "2nd Floor · Quiet Study Bay 4",
    privateDetails:
      "Small teal dot sticker inside the lid; Bluetooth device name starts with 'AR-Buds'.",
    status: "Potential Match",
    reporterId: "usr-custodian-1",
    reporterName: "Ramesh Gowda",
    custodianHolder: "Central Library Counter",
    createdAt: "2026-12-06T10:30:00Z",
    updatedAt: "2026-12-06T11:15:00Z",
  },
  {
    id: "LST-1088",
    type: "lost",
    title: "Black Wireless Earbuds in Charging Case",
    category: "Electronics",
    description:
      "Left my matte black wireless earbuds while studying before the 11 AM Data Structures lab.",
    color: "Black",
    date: "2026-12-06",
    time: "09:50",
    location: "Central Library",
    locationDetail: "2nd Floor Reading Tables",
    privateDetails:
      "Teal dot sticker inside lid hinge and paired under name AR-Buds.",
    status: "Potential Match",
    reporterId: "usr-student-1",
    reporterName: "Ananya Rao",
    custodianHolder: "Owner Seeking Item",
    createdAt: "2026-12-06T11:10:00Z",
    updatedAt: "2026-12-06T11:15:00Z",
  },
  {
    id: "FND-2038",
    type: "found",
    title: "Brushed Steel Insulated Water Bottle",
    category: "Bottles & Essentials",
    description:
      "750 ml stainless steel flask with dark loop cap found after the afternoon seminar.",
    color: "Silver",
    date: "2026-12-05",
    time: "16:40",
    location: "CSE Block",
    locationDetail: "Seminar Hall 2 · Back Row",
    privateDetails:
      "Two small dents on the base rim and an IEEE CAS RNSIT sticker near the bottom.",
    status: "Reported",
    reporterId: "usr-faculty-1",
    reporterName: "Dr. Karthik Hegde",
    custodianHolder: "CSE Block Dept Desk",
    createdAt: "2026-12-05T17:00:00Z",
    updatedAt: "2026-12-05T17:00:00Z",
  },
  {
    id: "FND-2034",
    type: "found",
    title: "Brass Keyring with Two Room Keys",
    category: "Keys & Accessories",
    description:
      "Worn brass ring holding two metallic keys and a braided cord fob.",
    color: "Brass",
    date: "2026-12-05",
    time: "18:20",
    location: "Hostel Block A & B",
    locationDetail: "Hostel Block B · North Courtyard Bench",
    privateDetails:
      "Engraved tag reads room number B-314 with a tiny compass charm attached.",
    status: "Reported",
    reporterId: "usr-custodian-1",
    reporterName: "Ramesh Gowda",
    custodianHolder: "Main Gate Security Office",
    createdAt: "2026-12-05T18:35:00Z",
    updatedAt: "2026-12-05T18:35:00Z",
  },
  {
    id: "FND-2029",
    type: "found",
    title: "Spiral Grid Engineering Notebook",
    category: "Books & Stationery",
    description:
      "Hardcover dark blue A5 spiral notebook with neatly drawn circuit diagrams inside.",
    color: "Blue",
    date: "2026-12-04",
    time: "13:10",
    location: "Main Cafeteria",
    locationDetail: "North Seating Wing",
    privateDetails:
      "Inside front cover has initials 'S.J.' and ESP32 pinout sticky notes.",
    status: "Reported",
    reporterId: "usr-student-1",
    reporterName: "Ananya Rao",
    custodianHolder: "Main Gate Security Office",
    createdAt: "2026-12-04T13:45:00Z",
    updatedAt: "2026-12-04T13:45:00Z",
  },
  {
    id: "FND-2019",
    type: "found",
    title: "RNSIT Student ID Lanyard & Access Card",
    category: "ID Cards & Belongings",
    description:
      "Standard campus lanyard found near the Hi-Tech Lab corridor. Name and photo hidden for privacy.",
    color: "Green",
    date: "2026-12-02",
    time: "15:25",
    location: "Hi-Tech Lab",
    locationDetail: "Corridor Outside Lab 3",
    privateDetails:
      "USN ends in 042, 3rd semester CSE, library barcode ends in 8891.",
    status: "Returned",
    reporterId: "usr-custodian-1",
    reporterName: "Ramesh Gowda",
    custodianHolder: "Returned to Owner",
    createdAt: "2026-12-02T15:30:00Z",
    updatedAt: "2026-12-03T11:00:00Z",
    handoverRecord: {
      approvedClaimId: "CLM-890",
      approvedBy: "Ramesh Gowda",
      approvedAt: "2026-12-03T09:15:00Z",
      returnedConfirmedBy: "Ramesh Gowda",
      returnedAt: "2026-12-03T11:00:00Z",
      handoverDesk: "Main Gate Security Office",
    },
  },
];

const INITIAL_CLAIMS: Claim[] = [
  {
    id: "CLM-901",
    itemId: "FND-2041",
    claimantId: "usr-student-1",
    claimantName: "Ananya Rao",
    claimantEmail: "ananya.rao@rnsit.ac.in",
    privateEvidence:
      "There is a small teal dot sticker inside the charging lid and the Bluetooth name shows as AR-Buds.",
    identifyingMarks: "Left bud mesh has slight scuff; case was around 60% charged.",
    status: "Under Verification",
    createdAt: "2026-12-06T12:05:00Z",
    updatedAt: "2026-12-06T12:20:00Z",
    reviewedBy: "Ramesh Gowda",
    reviewNote: "Evidence aligns closely; awaiting final approval for desk handover.",
  },
  {
    id: "CLM-890",
    itemId: "FND-2019",
    claimantId: "usr-student-1",
    claimantName: "Ramesh Student",
    claimantEmail: "student042@rnsit.ac.in",
    privateEvidence: "USN ends in 042 and library barcode ends in 8891.",
    identifyingMarks: "Green lanyard clasp slightly bent.",
    status: "Approved for Handover",
    createdAt: "2026-12-02T17:10:00Z",
    updatedAt: "2026-12-03T09:15:00Z",
    reviewedBy: "Ramesh Gowda",
    reviewNote: "Verified against physical ID card at security office.",
    handoverPin: "482910",
    handoverDesk: "Main Gate Security Office",
  },
];

const INITIAL_AUDIT: AuditEntry[] = [
  {
    id: "AUD-101",
    timestamp: "2026-12-03T09:15:00Z",
    actorId: "usr-custodian-1",
    actorName: "Ramesh Gowda",
    actorRole: "custodian",
    action: "CLAIM_APPROVED_FOR_HANDOVER",
    targetId: "CLM-890",
    summary:
      "Approved claim CLM-890 for FND-2019 handover at Main Gate Security Office (PIN issued; awaiting physical collection).",
  },
  {
    id: "AUD-102",
    timestamp: "2026-12-03T11:00:00Z",
    actorId: "usr-custodian-1",
    actorName: "Ramesh Gowda",
    actorRole: "custodian",
    action: "PHYSICAL_HANDOVER_CONFIRMED",
    targetId: "FND-2019",
    summary:
      "Physical collection confirmed for FND-2019 with PIN verification. Item status transitioned to Returned.",
  },
  {
    id: "AUD-103",
    timestamp: "2026-12-06T10:30:00Z",
    actorId: "usr-custodian-1",
    actorName: "Ramesh Gowda",
    actorRole: "custodian",
    action: "REPORT_CREATED",
    targetId: "FND-2041",
    summary: "Logged found item FND-2041 (Matte Black Wireless Earbuds) at Central Library.",
  },
  {
    id: "AUD-104",
    timestamp: "2026-12-06T12:05:00Z",
    actorId: "usr-student-1",
    actorName: "Ananya Rao",
    actorRole: "student",
    action: "CLAIM_SUBMITTED",
    targetId: "CLM-901",
    summary: "Submitted private ownership claim CLM-901 for item FND-2041.",
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "NTF-1",
    userId: "usr-student-1",
    message:
      "Potential match suggested between your lost earbuds (LST-1088) and found item FND-2041.",
    createdAt: "2026-12-06T11:16:00Z",
    read: false,
    link: "/item/FND-2041",
  },
  {
    id: "NTF-2",
    userId: "usr-student-1",
    message: "Your claim CLM-901 on FND-2041 is now Under Verification by Campus Security.",
    createdAt: "2026-12-06T12:20:00Z",
    read: false,
    link: "/dashboard",
  },
];

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed?.items?.length && parsed?.users?.length) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    users: INITIAL_USERS,
    currentUserId: INITIAL_USERS[0].id,
    items: INITIAL_ITEMS,
    claims: INITIAL_CLAIMS,
    auditLog: INITIAL_AUDIT,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export interface CreateReportInput {
  type: ReportType;
  title: string;
  category: ItemCategory;
  description: string;
  color: string;
  date: string;
  time: string;
  location: CampusZone;
  locationDetail: string;
  photoUrl?: string;
  privateDetails: string;
  custodianHolder?: string;
}

interface FoundContextValue {
  users: UserAccount[];
  currentUser: UserAccount;
  items: ItemReport[];
  claims: Claim[];
  auditLog: AuditEntry[];
  notifications: NotificationItem[];
  switchDemoUser: (userId: string) => void;
  registerOrSignIn: (name: string, email: string, usnOrDept: string) => void;
  createReport: (input: CreateReportInput) => ItemReport;
  updateReport: (
    itemId: string,
    patch: Partial<Pick<ItemReport, "title" | "description" | "locationDetail" | "privateDetails">>
  ) => void;
  withdrawReport: (itemId: string) => void;
  flagSuspiciousReport: (itemId: string, reason: string) => void;
  clearSuspiciousFlag: (itemId: string) => void;
  submitClaim: (
    itemId: string,
    privateEvidence: string,
    identifyingMarks: string
  ) => Claim;
  markClaimUnderVerification: (claimId: string) => void;
  approveClaimForHandover: (
    claimId: string,
    handoverDesk: string,
    reviewNote: string
  ) => { ok: boolean; pin?: string; error?: string };
  rejectClaim: (claimId: string, reviewNote: string) => void;
  confirmPhysicalHandover: (
    claimId: string,
    enteredPin: string
  ) => { ok: boolean; error?: string };
  assignUserRole: (
    targetUserId: string,
    newRole: UserRole
  ) => { ok: boolean; error?: string };
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const FoundContext = createContext<FoundContextValue | null>(null);

export function FoundProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentUser = useMemo(
    () =>
      state.users.find((u) => u.id === state.currentUserId) ?? state.users[0],
    [state.users, state.currentUserId]
  );

  const appendAudit = (
    log: AuditEntry[],
    actor: UserAccount,
    action: AuditEntry["action"],
    targetId: string,
    summary: string
  ): AuditEntry[] => [
    {
      id: `AUD-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      targetId,
      summary,
    },
    ...log,
  ];

  const switchDemoUser = (userId: string) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  };

  const registerOrSignIn = (name: string, email: string, usnOrDept: string) => {
    const cleanEmail = email.trim().toLowerCase();
    setState((prev) => {
      const existing = prev.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (existing) {
        return { ...prev, currentUserId: existing.id };
      }
      // PRODUCT.md: No self-assignment of admin or custodian roles.
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: cleanEmail,
        usnOrDept: usnOrDept.trim() || "RNSIT Campus Member",
        role: "student",
        verifiedEmail: cleanEmail.endsWith("@rnsit.ac.in"),
      };
      return {
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
      };
    });
  };

  const createReport = (input: CreateReportInput): ItemReport => {
    const prefix = input.type === "found" ? "FND" : "LST";
    const id = `${prefix}-${Math.floor(2100 + Math.random() * 7800)}`;
    const now = new Date().toISOString();

    const newItem: ItemReport = {
      id,
      type: input.type,
      title: input.title.trim(),
      category: input.category,
      description: input.description.trim(),
      color: input.color.trim(),
      date: input.date,
      time: input.time,
      location: input.location,
      locationDetail: input.locationDetail.trim(),
      photoUrl: input.photoUrl,
      privateDetails: input.privateDetails.trim(),
      status: "Reported",
      reporterId: currentUser.id,
      reporterName: currentUser.name,
      custodianHolder:
        input.custodianHolder ||
        (input.type === "found" ? `${input.location} Desk` : "Owner Seeking Item"),
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => {
      const matches = computePotentialMatches(newItem, prev.items);
      const itemWithMatchStatus: ItemReport =
        matches.length > 0 ? { ...newItem, status: "Potential Match" } : newItem;

      const matchedIds = new Set(matches.map((m) => m.candidate.id));
      const updatedItems = prev.items.map((item) =>
        matchedIds.has(item.id) && item.status === "Reported"
          ? { ...item, status: "Potential Match" as const, updatedAt: now }
          : item
      );

      const newNotifs: NotificationItem[] =
        matches.length > 0
          ? [
              {
                id: `NTF-${Date.now()}`,
                userId: currentUser.id,
                message: `Rule-based engine found ${matches.length} potential match suggestion(s) for ${itemWithMatchStatus.id}.`,
                createdAt: now,
                read: false,
                link: `/item/${itemWithMatchStatus.id}`,
              },
              ...prev.notifications,
            ]
          : prev.notifications;

      return {
        ...prev,
        items: [itemWithMatchStatus, ...updatedItems],
        notifications: newNotifs,
        auditLog: appendAudit(
          prev.auditLog,
          currentUser,
          "REPORT_CREATED",
          itemWithMatchStatus.id,
          `Reported ${itemWithMatchStatus.type} item ${itemWithMatchStatus.id} (${itemWithMatchStatus.title}) at ${itemWithMatchStatus.location}.`
        ),
      };
    });

    return newItem;
  };

  const updateReport = (
    itemId: string,
    patch: Partial<Pick<ItemReport, "title" | "description" | "locationDetail" | "privateDetails">>
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, ...patch, updatedAt: now } : item
      ),
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "REPORT_UPDATED",
        itemId,
        `Updated report details for ${itemId}.`
      ),
    }));
  };

  const withdrawReport = (itemId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? { ...item, status: "Closed/Withdrawn", updatedAt: now }
          : item
      ),
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "REPORT_WITHDRAWN",
        itemId,
        `Closed/withdrew item report ${itemId}.`
      ),
    }));
  };

  const flagSuspiciousReport = (itemId: string, reason: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              suspiciousFlag: {
                flagged: true,
                reason: reason.trim() || "Flagged for custodian moderation",
                flaggedBy: currentUser.name,
                flaggedAt: now,
              },
            }
          : item
      ),
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "REPORT_FLAGGED",
        itemId,
        `Flagged report ${itemId} for moderation review: ${reason}.`
      ),
    }));
  };

  const clearSuspiciousFlag = (itemId: string) => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? { ...item, suspiciousFlag: undefined, updatedAt: now }
          : item
      ),
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "REPORT_FLAG_CLEARED",
        itemId,
        `Cleared moderation flag on report ${itemId} after custodian review.`
      ),
    }));
  };

  const submitClaim = (
    itemId: string,
    privateEvidence: string,
    identifyingMarks: string
  ): Claim => {
    const now = new Date().toISOString();
    const newClaim: Claim = {
      id: `CLM-${Math.floor(910 + Math.random() * 890)}`,
      itemId,
      claimantId: currentUser.id,
      claimantName: currentUser.name,
      claimantEmail: currentUser.email,
      privateEvidence: privateEvidence.trim(),
      identifyingMarks: identifyingMarks.trim(),
      status: "Submitted",
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      claims: [newClaim, ...prev.claims],
      notifications: [
        {
          id: `NTF-${Date.now()}`,
          userId: currentUser.id,
          message: `Ownership claim ${newClaim.id} submitted for ${itemId}. Private proof sealed for custodian review.`,
          createdAt: now,
          read: false,
          link: "/dashboard",
        },
        ...prev.notifications,
      ],
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "CLAIM_SUBMITTED",
        newClaim.id,
        `Submitted ownership claim ${newClaim.id} for item ${itemId}.`
      ),
    }));

    return newClaim;
  };

  const markClaimUnderVerification = (claimId: string) => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: "Under Verification",
              reviewedBy: currentUser.name,
              updatedAt: now,
            }
          : c
      ),
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "CLAIM_UNDER_VERIFICATION",
        claimId,
        `Moved claim ${claimId} to Under Verification.`
      ),
    }));
  };

  const approveClaimForHandover = (
    claimId: string,
    handoverDesk: string,
    reviewNote: string
  ) => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") {
      return { ok: false, error: "Only Custodians or Administrators can approve handovers." };
    }
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date().toISOString();

    setState((prev) => {
      const targetClaim = prev.claims.find((c) => c.id === claimId);
      if (!targetClaim) return prev;

      return {
        ...prev,
        claims: prev.claims.map((c) =>
          c.id === claimId
            ? {
                ...c,
                status: "Approved for Handover",
                reviewedBy: currentUser.name,
                reviewNote: reviewNote.trim() || "Ownership evidence verified.",
                handoverPin: pin,
                handoverDesk,
                updatedAt: now,
              }
            : c
        ),
        // HANDOVER RULE (PRODUCT.md): Approved for Handover does NOT mark item as Returned.
        items: prev.items.map((item) =>
          item.id === targetClaim.itemId
            ? {
                ...item,
                updatedAt: now,
                handoverRecord: {
                  approvedClaimId: claimId,
                  approvedBy: currentUser.name,
                  approvedAt: now,
                  handoverDesk,
                },
              }
            : item
        ),
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            userId: targetClaim.claimantId,
            message: `Claim ${claimId} is Approved for Handover at ${handoverDesk}. Present handover PIN ${pin} at physical collection.`,
            createdAt: now,
            read: false,
            link: "/dashboard",
          },
          ...prev.notifications,
        ],
        auditLog: appendAudit(
          prev.auditLog,
          currentUser,
          "CLAIM_APPROVED_FOR_HANDOVER",
          claimId,
          `Approved claim ${claimId} for handover at ${handoverDesk}. Item remains open until physical collection is confirmed.`
        ),
      };
    });

    return { ok: true, pin };
  };

  const rejectClaim = (claimId: string, reviewNote: string) => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") return;
    const now = new Date().toISOString();

    setState((prev) => {
      const targetClaim = prev.claims.find((c) => c.id === claimId);
      if (!targetClaim) return prev;
      // PRODUCT.md: Rejected claim does NOT automatically close the item report.
      return {
        ...prev,
        claims: prev.claims.map((c) =>
          c.id === claimId
            ? {
                ...c,
                status: "Rejected",
                reviewedBy: currentUser.name,
                reviewNote:
                  reviewNote.trim() ||
                  "Provided details did not match sealed ownership evidence.",
                updatedAt: now,
              }
            : c
        ),
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            userId: targetClaim.claimantId,
            message: `Claim ${claimId} was not verified. Item report ${targetClaim.itemId} remains open for valid claims.`,
            createdAt: now,
            read: false,
            link: "/dashboard",
          },
          ...prev.notifications,
        ],
        auditLog: appendAudit(
          prev.auditLog,
          currentUser,
          "CLAIM_REJECTED",
          claimId,
          `Rejected claim ${claimId}. Item ${targetClaim.itemId} remains open.`
        ),
      };
    });
  };

  const confirmPhysicalHandover = (claimId: string, enteredPin: string) => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") {
      return { ok: false, error: "Unauthorized: custodian or admin role required." };
    }
    const targetClaim = state.claims.find((c) => c.id === claimId);
    if (!targetClaim || targetClaim.status !== "Approved for Handover") {
      return { ok: false, error: "Claim must be Approved for Handover first." };
    }
    if (enteredPin.trim() !== targetClaim.handoverPin) {
      return { ok: false, error: "Handover PIN does not match. Physical collection not confirmed." };
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === targetClaim.itemId
          ? {
              ...item,
              status: "Returned",
              custodianHolder: "Returned to Owner",
              updatedAt: now,
              handoverRecord: {
                approvedClaimId: claimId,
                approvedBy: item.handoverRecord?.approvedBy ?? currentUser.name,
                approvedAt: item.handoverRecord?.approvedAt ?? now,
                handoverDesk:
                  item.handoverRecord?.handoverDesk ??
                  targetClaim.handoverDesk ??
                  "Main Gate Security Office",
                returnedConfirmedBy: currentUser.name,
                returnedAt: now,
              },
            }
          : item
      ),
      notifications: [
        {
          id: `NTF-${Date.now()}`,
          userId: targetClaim.claimantId,
          message: `Physical handover confirmed for ${targetClaim.itemId}. Status is now officially Returned.`,
          createdAt: now,
          read: false,
          link: `/item/${targetClaim.itemId}`,
        },
        ...prev.notifications,
      ],
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "PHYSICAL_HANDOVER_CONFIRMED",
        targetClaim.itemId,
        `Confirmed physical collection of ${targetClaim.itemId} via PIN for claim ${claimId}. Status updated to Returned.`
      ),
    }));

    return { ok: true };
  };

  const assignUserRole = (targetUserId: string, newRole: UserRole) => {
    if (currentUser.role !== "admin") {
      return { ok: false, error: "Only Campus Administrators can assign roles." };
    }
    if (targetUserId === currentUser.id) {
      return { ok: false, error: "Administrators cannot self-modify their own role." };
    }

    setState((prev) => {
      const target = prev.users.find((u) => u.id === targetUserId);
      if (!target) return prev;
      return {
        ...prev,
        users: prev.users.map((u) =>
          u.id === targetUserId ? { ...u, role: newRole } : u
        ),
        auditLog: appendAudit(
          prev.auditLog,
          currentUser,
          "ROLE_ASSIGNED",
          targetUserId,
          `Assigned role '${newRole}' to ${target.name} (${target.email}).`
        ),
      };
    });

    return { ok: true };
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      users: INITIAL_USERS,
      currentUserId: INITIAL_USERS[0].id,
      items: INITIAL_ITEMS,
      claims: INITIAL_CLAIMS,
      auditLog: INITIAL_AUDIT,
      notifications: INITIAL_NOTIFICATIONS,
    });
  };

  return (
    <FoundContext.Provider
      value={{
        users: state.users,
        currentUser,
        items: state.items,
        claims: state.claims,
        auditLog: state.auditLog,
        notifications: state.notifications,
        switchDemoUser,
        registerOrSignIn,
        createReport,
        updateReport,
        withdrawReport,
        flagSuspiciousReport,
        clearSuspiciousFlag,
        submitClaim,
        markClaimUnderVerification,
        approveClaimForHandover,
        rejectClaim,
        confirmPhysicalHandover,
        assignUserRole,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </FoundContext.Provider>
  );
}

export function useFound() {
  const ctx = useContext(FoundContext);
  if (!ctx) throw new Error("useFound must be used within FoundProvider");
  return ctx;
}
