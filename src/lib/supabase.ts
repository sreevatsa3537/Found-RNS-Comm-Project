import { createClient } from "@supabase/supabase-js";
import type {
  AuditEntry,
  CampusZone,
  Claim,
  ItemCategory,
  ItemReport,
  NotificationItem,
  UserAccount,
  UserRole,
} from "@/types/found";

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabaseUrl =
  typeof rawSupabaseUrl === "string" ? rawSupabaseUrl.trim() : "";
const supabaseAnonKey =
  typeof rawSupabaseAnonKey === "string" ? rawSupabaseAnonKey.trim() : "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export interface DbProfileRow {
  id: string;
  name: string;
  email: string;
  usn_or_dept: string;
  role: UserRole;
  verified_email: boolean;
}

export interface DbItemRow {
  id: string;
  type: "lost" | "found";
  title: string;
  category: string;
  description: string;
  color: string;
  date: string;
  time: string;
  location: string;
  location_detail: string;
  photo_url: string | null;
  status: ItemReport["status"];
  reporter_id: string;
  reporter_name: string;
  custodian_holder: string;
  suspicious_flag: ItemReport["suspiciousFlag"] | null;
  handover_record: ItemReport["handoverRecord"] | null;
  created_at: string;
  updated_at: string;
}

export interface DbPrivateProofRow {
  item_id: string;
  reporter_id: string;
  private_details: string;
  updated_at: string;
}

export interface DbClaimRow {
  id: string;
  item_id: string;
  claimant_id: string;
  claimant_name: string;
  claimant_email: string;
  private_evidence: string;
  identifying_marks: string;
  status: Claim["status"];
  reviewed_by: string | null;
  review_note: string | null;
  handover_pin: string | null;
  handover_desk: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbAuditRow {
  id: string;
  timestamp: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: UserRole;
  action: AuditEntry["action"];
  target_id: string;
  summary: string;
}

export interface DbNotificationRow {
  id: string;
  user_id: string;
  message: string;
  read: boolean;
  link: string | null;
  created_at: string;
}

export function mapProfileRow(row: DbProfileRow): UserAccount {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    usnOrDept: row.usn_or_dept,
    role: row.role,
    verifiedEmail: row.verified_email,
  };
}

export function mapItemRow(row: DbItemRow, privateDetails = ""): ItemReport {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    category: row.category as ItemCategory,
    description: row.description,
    color: row.color,
    date: row.date,
    time: row.time,
    location: row.location as CampusZone,
    locationDetail: row.location_detail,
    photoUrl: row.photo_url ?? undefined,
    privateDetails,
    status: row.status,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name,
    custodianHolder: row.custodian_holder,
    suspiciousFlag: row.suspicious_flag ?? undefined,
    handoverRecord: row.handover_record ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapClaimRow(row: DbClaimRow): Claim {
  return {
    id: row.id,
    itemId: row.item_id,
    claimantId: row.claimant_id,
    claimantName: row.claimant_name,
    claimantEmail: row.claimant_email,
    privateEvidence: row.private_evidence,
    identifyingMarks: row.identifying_marks,
    status: row.status,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewNote: row.review_note ?? undefined,
    handoverPin: row.handover_pin ?? undefined,
    handoverDesk: row.handover_desk ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAuditRow(row: DbAuditRow): AuditEntry {
  return {
    id: row.id,
    timestamp: row.timestamp,
    actorId: row.actor_id ?? "system",
    actorName: row.actor_name,
    actorRole: row.actor_role,
    action: row.action,
    targetId: row.target_id,
    summary: row.summary,
  };
}

export function mapNotificationRow(row: DbNotificationRow): NotificationItem {
  return {
    id: row.id,
    userId: row.user_id,
    message: row.message,
    read: row.read,
    link: row.link ?? undefined,
    createdAt: row.created_at,
  };
}
