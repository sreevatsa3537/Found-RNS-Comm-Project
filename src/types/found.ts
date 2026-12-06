export type ReportType = "lost" | "found";

export type ItemStatus =
  | "Reported"
  | "Potential Match"
  | "Returned"
  | "Closed/Withdrawn";

export type ClaimStatus =
  | "Submitted"
  | "Under Verification"
  | "Approved for Handover"
  | "Rejected";

export type UserRole = "student" | "faculty" | "custodian" | "admin";

export type ItemCategory =
  | "Electronics"
  | "Keys & Accessories"
  | "Books & Stationery"
  | "ID Cards & Belongings"
  | "Bottles & Essentials"
  | "Bags & Apparel";

export const ITEM_CATEGORIES: ItemCategory[] = [
  "Electronics",
  "Keys & Accessories",
  "Books & Stationery",
  "ID Cards & Belongings",
  "Bottles & Essentials",
  "Bags & Apparel",
];

export const CAMPUS_ZONES = [
  "Central Library",
  "CSE Block",
  "ECE & ISE Block",
  "Admin Block",
  "Main Cafeteria",
  "Hostel Block A & B",
  "Hi-Tech Lab",
  "Sports Ground & Quadrangle",
  "Main Gate Security Office",
] as const;

export type CampusZone = (typeof CAMPUS_ZONES)[number];

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  usnOrDept: string;
  role: UserRole;
  verifiedEmail: boolean;
}

export interface ItemReport {
  id: string;
  type: ReportType;
  title: string;
  category: ItemCategory;
  description: string;
  color: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: CampusZone;
  locationDetail: string;
  photoUrl?: string;
  /** Sealed private proof — NEVER exposed on public listings */
  privateDetails: string;
  status: ItemStatus;
  reporterId: string;
  reporterName: string;
  custodianHolder: string;
  createdAt: string;
  updatedAt: string;
  suspiciousFlag?: {
    flagged: boolean;
    reason: string;
    flaggedBy: string;
    flaggedAt: string;
  };
  /** Recorded strictly after physical collection is confirmed */
  handoverRecord?: {
    approvedClaimId: string;
    approvedBy: string;
    approvedAt: string;
    returnedConfirmedBy?: string;
    returnedAt?: string;
    handoverDesk: string;
  };
}

export interface Claim {
  id: string;
  itemId: string;
  claimantId: string;
  claimantName: string;
  claimantEmail: string;
  /** Sealed private ownership evidence — visible only to claimant + custodian/admin */
  privateEvidence: string;
  identifyingMarks: string;
  status: ClaimStatus;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewNote?: string;
  handoverPin?: string;
  handoverDesk?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action:
    | "REPORT_CREATED"
    | "REPORT_UPDATED"
    | "REPORT_WITHDRAWN"
    | "REPORT_FLAGGED"
    | "REPORT_FLAG_CLEARED"
    | "CLAIM_SUBMITTED"
    | "CLAIM_UNDER_VERIFICATION"
    | "CLAIM_APPROVED_FOR_HANDOVER"
    | "CLAIM_REJECTED"
    | "PHYSICAL_HANDOVER_CONFIRMED"
    | "ROLE_ASSIGNED";
  targetId: string;
  summary: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface MatchSuggestion {
  candidate: ItemReport;
  confidence: number; // 0-100
  reasons: string[];
}

export interface DuplicateCandidate {
  candidate: ItemReport;
  similarity: number; // 0-100
  reasons: string[];
}
