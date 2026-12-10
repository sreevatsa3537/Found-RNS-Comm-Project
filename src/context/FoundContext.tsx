import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import {
  applyClaimRejection,
  deriveSyncStatus,
  isInstitutionalEmail,
  resolveCompetingClaimsOnReturn,
  validateHandoverApproval,
  validatePhysicalHandover,
  validateRoleAssignment,
  type DbSyncState,
  type DerivedSyncStatus,
  type RealtimeState,
} from "@/lib/handoverLogic";
import {
  deletePublicItemPhoto,
  extractStorageObjectPath,
  isDataUri,
  uploadPublicItemPhoto,
  validateItemPhotoFile,
} from "@/lib/storage";
import {
  isSupabaseConfigured,
  mapAuditRow,
  mapClaimRow,
  mapNotificationRow,
  mapProfileRow,
  mapPublicItemRow,
  OWN_ITEM_COLUMNS,
  PUBLIC_ITEM_COLUMNS,
  supabase,
  type DbAuditRow,
  type DbClaimRow,
  type DbItemInternalRow,
  type DbItemRow,
  type DbNotificationRow,
  type DbPrivateProofRow,
  type DbProfileRow,
  type DbPublicItemRow,
} from "@/lib/supabase";

/** Explicit local-only demo persistence key. NEVER used when Supabase is configured. */
export const DEMO_STORAGE_KEY = "found_rnsit_local_demo_v1";
const LEGACY_STORAGE_KEY = "found_rnsit_state_v1";

export type SyncStatus = DerivedSyncStatus;
export type { RealtimeState };

interface FoundState {
  users: UserAccount[];
  currentUserId: string;
  items: ItemReport[];
  claims: Claim[];
  auditLog: AuditEntry[];
  notifications: NotificationItem[];
}

const PUBLIC_GUEST_USER: UserAccount = {
  id: "guest-public",
  name: "Campus Visitor",
  email: "",
  usnOrDept: "Sign in with @rnsit.ac.in",
  role: "student",
  verifiedEmail: false,
};

const INITIAL_DEMO_USERS: UserAccount[] = [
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

const INITIAL_DEMO_ITEMS: ItemReport[] = [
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

const INITIAL_DEMO_CLAIMS: Claim[] = [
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

const INITIAL_DEMO_AUDIT: AuditEntry[] = [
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

const INITIAL_DEMO_NOTIFICATIONS: NotificationItem[] = [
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

function createEmptyRemoteState(): FoundState {
  return {
    users: [],
    currentUserId: PUBLIC_GUEST_USER.id,
    items: [],
    claims: [],
    auditLog: [],
    notifications: [],
  };
}

function createFreshDemoState(): FoundState {
  return {
    users: INITIAL_DEMO_USERS,
    currentUserId: INITIAL_DEMO_USERS[0].id,
    items: INITIAL_DEMO_ITEMS,
    claims: INITIAL_DEMO_CLAIMS,
    auditLog: INITIAL_DEMO_AUDIT,
    notifications: INITIAL_DEMO_NOTIFICATIONS,
  };
}

function loadInitialDemoState(): FoundState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FoundState;
      if (parsed?.items?.length && parsed?.users?.length) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed demo data
  }
  return createFreshDemoState();
}

function clearSensitiveLocalStorage(): void {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function upsertById<T extends { id: string }>(list: T[], incoming: T): T[] {
  const exists = list.some((entry) => entry.id === incoming.id);
  if (!exists) return [incoming, ...list];
  return list.map((entry) => (entry.id === incoming.id ? incoming : entry));
}

function hasStringId(val: unknown): val is { id: string } {
  return (
    typeof val === "object" &&
    val !== null &&
    typeof (val as { id?: unknown }).id === "string"
  );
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
  photoFile?: File | null;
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
  syncStatus: SyncStatus;
  realtimeStatus: RealtimeState;
  syncError: string | null;
  isSupabaseEnabled: boolean;
  isSupabaseAuthenticated: boolean;
  refreshFromSupabase: () => Promise<void>;
  signInWithSupabase: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signUpWithSupabase: (
    name: string,
    email: string,
    password: string,
    usnOrDept: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signOutSupabase: () => Promise<void>;
  switchDemoUser: (userId: string) => void;
  registerOrSignIn: (name: string, email: string, usnOrDept: string) => void;
  createReport: (
    input: CreateReportInput
  ) => Promise<{ ok: boolean; item?: ItemReport; error?: string }>;
  updateReport: (
    itemId: string,
    patch: Partial<
      Pick<ItemReport, "title" | "description" | "locationDetail" | "privateDetails">
    >
  ) => Promise<{ ok: boolean; error?: string }>;
  withdrawReport: (itemId: string) => Promise<{ ok: boolean; error?: string }>;
  flagSuspiciousReport: (
    itemId: string,
    reason: string
  ) => Promise<{ ok: boolean; error?: string }>;
  clearSuspiciousFlag: (
    itemId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  submitClaim: (
    itemId: string,
    privateEvidence: string,
    identifyingMarks: string
  ) => Promise<{ ok: boolean; claim?: Claim; error?: string }>;
  markClaimUnderVerification: (
    claimId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  approveClaimForHandover: (
    claimId: string,
    handoverDesk: string,
    reviewNote: string
  ) => Promise<{ ok: boolean; pin?: string; error?: string }>;
  rejectClaim: (
    claimId: string,
    reviewNote: string
  ) => Promise<{ ok: boolean; error?: string }>;
  confirmPhysicalHandover: (
    claimId: string,
    enteredPin: string
  ) => Promise<{ ok: boolean; error?: string }>;
  assignUserRole: (
    targetUserId: string,
    newRole: UserRole
  ) => Promise<{ ok: boolean; error?: string }>;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const FoundContext = createContext<FoundContextValue | null>(null);

export function FoundProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FoundState>(() =>
    isSupabaseConfigured ? createEmptyRemoteState() : loadInitialDemoState()
  );

  // Track database read health & Realtime WebSocket status separately (P1 audit fix)
  const [dbSyncState, setDbSyncState] = useState<DbSyncState>(
    isSupabaseConfigured ? "connecting" : "idle"
  );
  const [realtimeState, setRealtimeState] = useState<RealtimeState>(
    isSupabaseConfigured ? "connecting" : "idle"
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);

  const syncStatus = useMemo(
    () =>
      deriveSyncStatus({
        isSupabaseConfigured,
        dbSyncState,
        realtimeState,
      }),
    [dbSyncState, realtimeState]
  );

  const privateProofCacheRef = useRef<Map<string, string>>(new Map());
  const internalRecordsCacheRef = useRef<Map<string, DbItemInternalRow>>(new Map());
  const ownItemIdsRef = useRef<Map<string, string>>(new Map());

  // Purge legacy localStorage key whenever Supabase backend mode is active
  useEffect(() => {
    if (isSupabaseConfigured) {
      clearSensitiveLocalStorage();
    }
  }, []);

  // ONLY persist to localStorage in explicit local demo mode (strip any blob/data photo URLs)
  useEffect(() => {
    if (isSupabaseConfigured) return;
    try {
      const sanitizedDemo: FoundState = {
        ...state,
        items: state.items.map((item) =>
          item.photoUrl &&
          (isDataUri(item.photoUrl) || item.photoUrl.startsWith("blob:"))
            ? { ...item, photoUrl: undefined }
            : item
        ),
      };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(sanitizedDemo));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const refreshFromSupabase = useCallback(async () => {
    const client = supabase;
    if (!client) return;

    try {
      const {
        data: { session },
        error: sessionError,
      } = await client.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      const activeAuthId = session?.user?.id ?? null;
      setAuthUserId(activeAuthId);

      // 1. Public-safe listings read strictly from `public_items` view with explicit safe columns
      const publicItemsRes = await client
        .from("public_items")
        .select(PUBLIC_ITEM_COLUMNS)
        .order("created_at", { ascending: false });

      if (publicItemsRes.error) {
        throw publicItemsRes.error;
      }

      const publicRows = (publicItemsRes.data ?? []) as DbPublicItemRow[];

      if (!activeAuthId) {
        privateProofCacheRef.current.clear();
        internalRecordsCacheRef.current.clear();
        ownItemIdsRef.current.clear();

        setState({
          users: [],
          currentUserId: PUBLIC_GUEST_USER.id,
          items: publicRows.map((row) => mapPublicItemRow(row)),
          claims: [],
          auditLog: [],
          notifications: [],
        });
        setDbSyncState("synced");
        setSyncError(null);
        return;
      }

      // 2. Authenticated user: fetch RLS-scoped personal/staff datasets and verify EVERY error
      const [
        ownItemsRes,
        proofsRes,
        internalRes,
        claimsRes,
        auditRes,
        notifsRes,
        profilesRes,
      ] = await Promise.all([
        client
          .from("items")
          .select(OWN_ITEM_COLUMNS)
          .order("created_at", { ascending: false }),
        client
          .from("item_private_proofs")
          .select("item_id, reporter_id, private_details, updated_at"),
        client
          .from("item_internal_records")
          .select(
            "item_id, reporter_id, reporter_name, custodian_holder, suspicious_flag, handover_record, updated_at"
          ),
        client
          .from("claims")
          .select(
            "id, item_id, claimant_id, claimant_name, claimant_email, private_evidence, identifying_marks, status, reviewed_by, review_note, handover_pin, handover_desk, created_at, updated_at"
          )
          .order("created_at", { ascending: false }),
        client
          .from("audit_log")
          .select(
            "id, timestamp, actor_id, actor_name, actor_role, action, target_id, summary"
          )
          .order("timestamp", { ascending: false })
          .limit(100),
        client
          .from("notifications")
          .select("id, user_id, message, read, link, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
        client
          .from("profiles")
          .select("id, name, email, usn_or_dept, role, verified_email"),
      ]);

      const queryErrors = [
        ownItemsRes.error && `items: ${ownItemsRes.error.message}`,
        proofsRes.error && `item_private_proofs: ${proofsRes.error.message}`,
        internalRes.error && `item_internal_records: ${internalRes.error.message}`,
        claimsRes.error && `claims: ${claimsRes.error.message}`,
        auditRes.error && `audit_log: ${auditRes.error.message}`,
        notifsRes.error && `notifications: ${notifsRes.error.message}`,
        profilesRes.error && `profiles: ${profilesRes.error.message}`,
      ].filter((e): e is string => Boolean(e));

      if (queryErrors.length > 0) {
        setDbSyncState("error");
        setSyncError(`Partial sync failure (${queryErrors.join("; ")})`);
        return;
      }

      const ownItemMap = new Map<string, string>();
      for (const row of (ownItemsRes.data ?? []) as DbItemRow[]) {
        ownItemMap.set(row.id, row.reporter_id);
      }
      ownItemIdsRef.current = ownItemMap;

      const proofMap = new Map<string, string>();
      for (const row of (proofsRes.data ?? []) as DbPrivateProofRow[]) {
        proofMap.set(row.item_id, row.private_details);
      }
      privateProofCacheRef.current = proofMap;

      const internalMap = new Map<string, DbItemInternalRow>();
      for (const row of (internalRes.data ?? []) as DbItemInternalRow[]) {
        internalMap.set(row.item_id, row);
      }
      internalRecordsCacheRef.current = internalMap;

      const remoteItems = publicRows.map((row) =>
        mapPublicItemRow(row, {
          reporterId: ownItemMap.get(row.id),
          privateDetails: proofMap.get(row.id) ?? "",
          internal: internalMap.get(row.id),
        })
      );
      const remoteClaims = ((claimsRes.data ?? []) as DbClaimRow[]).map(
        mapClaimRow
      );
      const remoteAudit = ((auditRes.data ?? []) as DbAuditRow[]).map(
        mapAuditRow
      );
      const remoteNotifs = (
        (notifsRes.data ?? []) as DbNotificationRow[]
      ).map(mapNotificationRow);
      const remoteProfiles = (
        (profilesRes.data ?? []) as DbProfileRow[]
      ).map(mapProfileRow);

      setState({
        users: remoteProfiles,
        currentUserId: activeAuthId,
        items: remoteItems,
        claims: remoteClaims,
        auditLog: remoteAudit,
        notifications: remoteNotifs,
      });

      setDbSyncState("synced");
      setSyncError(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to reach Supabase backend.";
      setDbSyncState("error");
      setSyncError(msg);
    }
  }, []);

  // Hydrate & wire Supabase Auth + Realtime Subscriptions + mobile tab catch-up
  useEffect(() => {
    const client = supabase;
    if (!client) {
      setDbSyncState("idle");
      setRealtimeState("idle");
      return;
    }

    let isMounted = true;
    setRealtimeState("connecting");
    void refreshFromSupabase();

    const {
      data: { subscription: authSub },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      const nextUid = session?.user?.id ?? null;
      setAuthUserId(nextUid);
      if (!nextUid) {
        privateProofCacheRef.current.clear();
        internalRecordsCacheRef.current.clear();
        ownItemIdsRef.current.clear();
        clearSensitiveLocalStorage();
        setState((prev) => ({
          users: [],
          currentUserId: PUBLIC_GUEST_USER.id,
          items: prev.items.map((item) => ({
            ...item,
            privateDetails: "",
            reporterId: "",
            reporterName: "",
            suspiciousFlag: undefined,
            handoverRecord: undefined,
            custodianHolder:
              item.status === "Returned"
                ? "Returned to Owner"
                : item.type === "lost"
                ? "Owner Seeking Item"
                : "Campus Custodian Desk",
          })),
          claims: [],
          auditLog: [],
          notifications: [],
        }));
      }
      void refreshFromSupabase();
    });

    // Subscribe to zero-PII `public_item_events` so ALL sessions (including
    // unrelated students & unauthenticated visitors) receive live cross-device updates
    const channel = client
      .channel("found-rnsit-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "public_item_events" },
        () => {
          if (!isMounted) return;
          void refreshFromSupabase();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "claims" },
        (payload) => {
          if (!isMounted) return;
          if (payload.eventType === "DELETE" || !hasStringId(payload.new)) {
            return;
          }
          const mapped = mapClaimRow(payload.new as unknown as DbClaimRow);
          setState((prev) => ({
            ...prev,
            claims: upsertById(prev.claims, mapped),
          }));
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "audit_log" },
        (payload) => {
          if (!isMounted || !hasStringId(payload.new)) return;
          const mapped = mapAuditRow(payload.new as unknown as DbAuditRow);
          setState((prev) => ({
            ...prev,
            auditLog: upsertById(prev.auditLog, mapped),
          }));
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        (payload) => {
          if (!isMounted) return;
          if (payload.eventType === "DELETE" || !hasStringId(payload.new)) {
            return;
          }
          const mapped = mapNotificationRow(
            payload.new as unknown as DbNotificationRow
          );
          setState((prev) => ({
            ...prev,
            notifications: upsertById(prev.notifications, mapped),
          }));
        }
      )
      .subscribe((status) => {
        if (!isMounted) return;
        if (status === "SUBSCRIBED") {
          setRealtimeState("subscribed");
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          setRealtimeState("disconnected");
          setSyncError(
            "Realtime channel disconnected — database reads still work; click sync to refresh."
          );
        }
      });

    // Controlled catch-up refresh when a mobile browser tab wakes from sleep
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && isMounted) {
        void refreshFromSupabase();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      document.removeEventListener("visibilitychange", handleVisibility);
      authSub.unsubscribe();
      void client.removeChannel(channel);
    };
  }, [refreshFromSupabase]);

  const currentUser = useMemo(() => {
    if (isSupabaseConfigured) {
      if (!authUserId) return PUBLIC_GUEST_USER;
      return (
        state.users.find((u) => u.id === authUserId) ?? {
          ...PUBLIC_GUEST_USER,
          id: authUserId,
          name: "Authenticated Member",
        }
      );
    }
    return (
      state.users.find((u) => u.id === state.currentUserId) ??
      state.users[0] ??
      INITIAL_DEMO_USERS[0]
    );
  }, [authUserId, state.users, state.currentUserId]);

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

  const signInWithSupabase = async (email: string, password: string) => {
    const client = supabase;
    if (!client) {
      return { ok: false, error: "Supabase is not configured in .env." };
    }
    const { error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    await refreshFromSupabase();
    return { ok: true };
  };

  const signUpWithSupabase = async (
    name: string,
    email: string,
    password: string,
    usnOrDept: string
  ) => {
    const client = supabase;
    if (!client) {
      return { ok: false, error: "Supabase is not configured in .env." };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!isInstitutionalEmail(cleanEmail)) {
      return {
        ok: false,
        error:
          "Registration is restricted to institutional @rnsit.ac.in email addresses.",
      };
    }

    const { error } = await client.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          name: name.trim(),
          usn_or_dept: usnOrDept.trim() || "RNSIT Campus Member",
        },
      },
    });
    if (error) return { ok: false, error: error.message };
    await refreshFromSupabase();
    return { ok: true };
  };

  const signOutSupabase = async () => {
    const client = supabase;
    privateProofCacheRef.current.clear();
    internalRecordsCacheRef.current.clear();
    ownItemIdsRef.current.clear();
    clearSensitiveLocalStorage();

    if (client) {
      await client.auth.signOut();
    }

    setAuthUserId(null);
    setState((prev) => ({
      users: [],
      currentUserId: PUBLIC_GUEST_USER.id,
      items: prev.items.map((item) => ({
        ...item,
        privateDetails: "",
        reporterId: "",
        reporterName: "",
        suspiciousFlag: undefined,
        handoverRecord: undefined,
        custodianHolder:
          item.status === "Returned"
            ? "Returned to Owner"
            : item.type === "lost"
            ? "Owner Seeking Item"
            : "Campus Custodian Desk",
      })),
      claims: [],
      auditLog: [],
      notifications: [],
    }));
    await refreshFromSupabase();
  };

  const switchDemoUser = (userId: string) => {
    if (isSupabaseConfigured) return;
    setState((prev) => ({ ...prev, currentUserId: userId }));
  };

  const registerOrSignIn = (name: string, email: string, usnOrDept: string) => {
    if (isSupabaseConfigured) return;
    const cleanEmail = email.trim().toLowerCase();
    setState((prev) => {
      const existing = prev.users.find(
        (u) => u.email.toLowerCase() === cleanEmail
      );
      if (existing) {
        return { ...prev, currentUserId: existing.id };
      }
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: cleanEmail,
        usnOrDept: usnOrDept.trim() || "RNSIT Campus Member",
        role: "student",
        verifiedEmail: false,
      };
      return {
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
      };
    });
  };

  // Phase 4 & P1 Upload Cleanup: Validated upload + automatic Storage rollback if RPC fails
  const createReport = async (
    input: CreateReportInput
  ): Promise<{ ok: boolean; item?: ItemReport; error?: string }> => {
    const prefix = input.type === "found" ? "FND" : "LST";
    const id = `${prefix}-${Math.floor(2100 + Math.random() * 7800)}`;
    const now = new Date().toISOString();

    let uploadedPhotoUrl: string | undefined;
    let uploadedObjectPath: string | null = null;

    if (input.photoFile) {
      const validation = validateItemPhotoFile(input.photoFile);
      if (!validation.ok) {
        return { ok: false, error: validation.error };
      }
    }

    const client = supabase;
    if (client) {
      if (!authUserId) {
        return {
          ok: false,
          error:
            "Please sign in with your @rnsit.ac.in account on the Dashboard before filing a report.",
        };
      }

      if (input.photoFile) {
        const uploadRes = await uploadPublicItemPhoto({
          file: input.photoFile,
          userId: authUserId,
          itemId: id,
        });
        if (!uploadRes.ok) {
          return { ok: false, error: uploadRes.error };
        }
        uploadedPhotoUrl = uploadRes.publicUrl;
        uploadedObjectPath = uploadRes.objectPath;
      }

      const draftForMatching: ItemReport = {
        id,
        type: input.type,
        title: input.title.trim(),
        category: input.category,
        description: input.description.trim(),
        color: input.color.trim(),
        date: input.date,
        time: input.time,
        location: input.location,
        locationDetail: input.locationDetail.trim() || "General Area",
        photoUrl: uploadedPhotoUrl,
        privateDetails: input.privateDetails.trim(),
        status: "Reported",
        reporterId: authUserId,
        reporterName: currentUser.name,
        custodianHolder:
          input.custodianHolder ||
          (input.type === "found" ? `${input.location} Desk` : "Owner Seeking Item"),
        createdAt: now,
        updatedAt: now,
      };

      const matches = computePotentialMatches(draftForMatching, state.items);
      const resolvedStatus: ItemReport["status"] =
        matches.length > 0 ? "Potential Match" : "Reported";

      const { data, error } = await client.rpc("create_item_report", {
        p_id: draftForMatching.id,
        p_type: draftForMatching.type,
        p_title: draftForMatching.title,
        p_category: draftForMatching.category,
        p_description: draftForMatching.description,
        p_color: draftForMatching.color,
        p_date: draftForMatching.date,
        p_time: draftForMatching.time,
        p_location: draftForMatching.location,
        p_location_detail: draftForMatching.locationDetail,
        p_photo_url: uploadedPhotoUrl ?? null,
        p_private_details: draftForMatching.privateDetails,
        p_custodian_holder: draftForMatching.custodianHolder,
        p_status: resolvedStatus,
      });

      const payload = data as { ok?: boolean; error?: string } | null;
      if (error || (payload && payload.ok === false)) {
        // Roll back the uploaded Storage file so no orphaned public photo remains
        if (uploadedObjectPath) {
          await deletePublicItemPhoto(uploadedObjectPath);
        }
        const message =
          error?.message ?? payload?.error ?? "Server rejected the report.";
        setSyncError(message);
        return { ok: false, error: `Could not save report: ${message}` };
      }

      await refreshFromSupabase();
      return {
        ok: true,
        item: { ...draftForMatching, status: resolvedStatus },
      };
    }

    // Explicit local demo mode
    if (input.photoFile) {
      uploadedPhotoUrl = URL.createObjectURL(input.photoFile);
    }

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
      locationDetail: input.locationDetail.trim() || "General Area",
      photoUrl: uploadedPhotoUrl,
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

    const matches = computePotentialMatches(newItem, state.items);
    const resolvedStatus: ItemReport["status"] =
      matches.length > 0 ? "Potential Match" : "Reported";
    const itemWithMatchStatus: ItemReport = {
      ...newItem,
      status: resolvedStatus,
    };

    setState((prev) => {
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

    return { ok: true, item: itemWithMatchStatus };
  };

  const updateReport = async (
    itemId: string,
    patch: Partial<
      Pick<ItemReport, "title" | "description" | "locationDetail" | "privateDetails">
    >
  ): Promise<{ ok: boolean; error?: string }> => {
    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("update_item_report", {
        p_item_id: itemId,
        p_title: patch.title ?? null,
        p_description: patch.description ?? null,
        p_location_detail: patch.locationDetail ?? null,
        p_private_details: patch.privateDetails ?? null,
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as { ok?: boolean; error?: string } | null;
      if (payload && payload.ok === false) {
        return { ok: false, error: payload.error ?? "Unable to update report." };
      }
      await refreshFromSupabase();
      return { ok: true };
    }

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
    return { ok: true };
  };

  // P1 Cleanup: When withdrawing a report, remove its public photo from Storage too
  const withdrawReport = async (
    itemId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("withdraw_item_report", {
        p_item_id: itemId,
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as {
        ok?: boolean;
        removed_photo_url?: string | null;
        error?: string;
      } | null;
      if (payload && payload.ok === false) {
        return {
          ok: false,
          error: payload.error ?? "Unable to withdraw report.",
        };
      }

      const objectPath = extractStorageObjectPath(payload?.removed_photo_url);
      if (objectPath) {
        await deletePublicItemPhoto(objectPath);
      }

      await refreshFromSupabase();
      return { ok: true };
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status: "Closed/Withdrawn",
              photoUrl: undefined,
              updatedAt: now,
            }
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
    return { ok: true };
  };

  const flagSuspiciousReport = async (
    itemId: string,
    reason: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const client = supabase;
    if (client) {
      if (!authUserId) {
        return {
          ok: false,
          error: "Please sign in with your @rnsit.ac.in account to flag a listing.",
        };
      }
      const { data, error } = await client.rpc("flag_item_report", {
        p_item_id: itemId,
        p_reason: reason,
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as { ok?: boolean; error?: string } | null;
      if (payload && payload.ok === false) {
        return { ok: false, error: payload.error ?? "Unable to flag listing." };
      }
      await refreshFromSupabase();
      return { ok: true };
    }

    const now = new Date().toISOString();
    const flagPayload = {
      flagged: true,
      reason: reason.trim() || "Flagged for custodian moderation",
      flaggedBy: currentUser.name,
      flaggedAt: now,
    };

    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, suspiciousFlag: flagPayload } : item
      ),
      auditLog: appendAudit(
        prev.auditLog,
        currentUser,
        "REPORT_FLAGGED",
        itemId,
        `Flagged report ${itemId} for moderation review: ${reason}.`
      ),
    }));
    return { ok: true };
  };

  const clearSuspiciousFlag = async (
    itemId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") {
      return {
        ok: false,
        error: "Only Custodians or Administrators can clear flags.",
      };
    }

    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("clear_item_flag", {
        p_item_id: itemId,
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as { ok?: boolean; error?: string } | null;
      if (payload && payload.ok === false) {
        return { ok: false, error: payload.error ?? "Unable to clear flag." };
      }
      await refreshFromSupabase();
      return { ok: true };
    }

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
    return { ok: true };
  };

  const submitClaim = async (
    itemId: string,
    privateEvidence: string,
    identifyingMarks: string
  ): Promise<{ ok: boolean; claim?: Claim; error?: string }> => {
    const now = new Date().toISOString();
    const claimId = `CLM-${Math.floor(910 + Math.random() * 890)}`;

    const client = supabase;
    if (client) {
      if (!authUserId) {
        return {
          ok: false,
          error:
            "Please sign in with your @rnsit.ac.in account on the Dashboard to submit a sealed ownership claim.",
        };
      }
      const { data, error } = await client.rpc("submit_ownership_claim", {
        p_claim_id: claimId,
        p_item_id: itemId,
        p_private_evidence: privateEvidence.trim(),
        p_identifying_marks: identifyingMarks.trim(),
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: `Could not submit claim: ${error.message}` };
      }
      const payload = data as {
        ok?: boolean;
        claim_id?: string;
        error?: string;
      } | null;
      if (!payload?.ok) {
        return {
          ok: false,
          error: payload?.error ?? "Claim submission failed.",
        };
      }
      await refreshFromSupabase();
      return {
        ok: true,
        claim: {
          id: payload.claim_id ?? claimId,
          itemId,
          claimantId: authUserId,
          claimantName: currentUser.name,
          claimantEmail: currentUser.email,
          privateEvidence: privateEvidence.trim(),
          identifyingMarks: identifyingMarks.trim(),
          status: "Submitted",
          createdAt: now,
          updatedAt: now,
        },
      };
    }

    const newClaim: Claim = {
      id: claimId,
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

    return { ok: true, claim: newClaim };
  };

  const markClaimUnderVerification = async (claimId: string) => {
    if (currentUser.role !== "admin" && currentUser.role !== "custodian") {
      return {
        ok: false,
        error: "Only Custodians or Administrators can update claim verification.",
      };
    }

    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc(
        "mark_claim_under_verification",
        { p_claim_id: claimId }
      );
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as { ok?: boolean; error?: string } | null;
      if (payload && payload.ok === false) {
        return { ok: false, error: payload.error ?? "Unable to update claim." };
      }
      await refreshFromSupabase();
      return { ok: true };
    }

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
    return { ok: true };
  };

  const approveClaimForHandover = async (
    claimId: string,
    handoverDesk: string,
    reviewNote: string
  ): Promise<{ ok: boolean; pin?: string; error?: string }> => {
    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("approve_claim_for_handover", {
        p_claim_id: claimId,
        p_handover_desk: handoverDesk,
        p_review_note: reviewNote,
      });

      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }

      const payload = data as
        | { ok?: boolean; pin?: string; error?: string }
        | null;

      if (!payload?.ok || !payload.pin) {
        return {
          ok: false,
          error: payload?.error ?? "Unable to approve claim for handover.",
        };
      }

      await refreshFromSupabase();
      return { ok: true, pin: payload.pin };
    }

    const targetClaim = state.claims.find((c) => c.id === claimId);
    const targetItem = targetClaim
      ? state.items.find((i) => i.id === targetClaim.itemId)
      : undefined;
    const itemClaims = targetClaim
      ? state.claims.filter((c) => c.itemId === targetClaim.itemId)
      : [];

    const check = validateHandoverApproval({
      actor: currentUser,
      claim: targetClaim,
      item: targetItem,
      allClaimsForItem: itemClaims,
    });
    if (!check.ok) return check;

    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date().toISOString();

    setState((prev) => ({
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
      items: prev.items.map((item) =>
        item.id === targetClaim!.itemId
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
          userId: targetClaim!.claimantId,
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
    }));

    return { ok: true, pin };
  };

  const rejectClaim = async (
    claimId: string,
    reviewNote: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("reject_claim", {
        p_claim_id: claimId,
        p_review_note: reviewNote,
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as { ok?: boolean; error?: string } | null;
      if (payload && payload.ok === false) {
        return { ok: false, error: payload.error ?? "Unable to reject claim." };
      }
      await refreshFromSupabase();
      return { ok: true };
    }

    if (currentUser.role !== "admin" && currentUser.role !== "custodian") {
      return {
        ok: false,
        error: "Only Custodians or Administrators can reject claims.",
      };
    }

    const now = new Date().toISOString();
    setState((prev) => {
      const targetClaim = prev.claims.find((c) => c.id === claimId);
      if (!targetClaim) return prev;
      const { updatedClaims, updatedItems } = applyClaimRejection({
        claims: prev.claims,
        items: prev.items,
        claimId,
        reviewerName: currentUser.name,
        reviewNote,
        nowIso: now,
      });
      return {
        ...prev,
        claims: updatedClaims,
        items: updatedItems,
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
    return { ok: true };
  };

  const confirmPhysicalHandover = async (
    claimId: string,
    enteredPin: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("confirm_physical_handover", {
        p_claim_id: claimId,
        p_entered_pin: enteredPin.trim(),
      });

      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }

      const payload = data as { ok?: boolean; error?: string } | null;
      if (!payload?.ok) {
        return {
          ok: false,
          error:
            payload?.error ??
            "Handover PIN confirmation failed. Item remains open.",
        };
      }

      await refreshFromSupabase();
      return { ok: true };
    }

    const targetClaim = state.claims.find((c) => c.id === claimId);
    const targetItem = targetClaim
      ? state.items.find((i) => i.id === targetClaim.itemId)
      : undefined;

    const check = validatePhysicalHandover({
      actor: currentUser,
      claim: targetClaim,
      item: targetItem,
      enteredPin,
    });
    if (!check.ok) return check;

    const now = new Date().toISOString();
    setState((prev) => {
      const { updatedClaims, closedClaimants } = resolveCompetingClaimsOnReturn(
        prev.claims,
        claimId,
        targetClaim!.itemId,
        currentUser.name,
        now
      );

      const competingNotifs: NotificationItem[] = closedClaimants.map(
        ({ claimId: closedId, claimantId }) => ({
          id: `NTF-${Date.now()}-${closedId}`,
          userId: claimantId,
          message: `Claim ${closedId} on ${targetClaim!.itemId} was closed because the item was physically returned to its verified owner.`,
          createdAt: now,
          read: false,
          link: "/dashboard",
        })
      );

      return {
        ...prev,
        claims: updatedClaims,
        items: prev.items.map((item) =>
          item.id === targetClaim!.itemId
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
                    targetClaim!.handoverDesk ??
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
            userId: targetClaim!.claimantId,
            message: `Physical handover confirmed for ${targetClaim!.itemId}. Status is now officially Returned.`,
            createdAt: now,
            read: false,
            link: `/item/${targetClaim!.itemId}`,
          },
          ...competingNotifs,
          ...prev.notifications,
        ],
        auditLog: appendAudit(
          prev.auditLog,
          currentUser,
          "PHYSICAL_HANDOVER_CONFIRMED",
          targetClaim!.itemId,
          `Confirmed physical collection of ${targetClaim!.itemId} via PIN for claim ${claimId}. Status updated to Returned.`
        ),
      };
    });

    return { ok: true };
  };

  const assignUserRole = async (
    targetUserId: string,
    newRole: UserRole
  ): Promise<{ ok: boolean; error?: string }> => {
    const check = validateRoleAssignment(currentUser, targetUserId);
    if (!check.ok) return check;

    const client = supabase;
    if (client) {
      if (!authUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { data, error } = await client.rpc("assign_user_role", {
        p_target_user_id: targetUserId,
        p_new_role: newRole,
      });
      if (error) {
        setSyncError(error.message);
        return { ok: false, error: error.message };
      }
      const payload = data as { ok?: boolean; error?: string } | null;
      if (!payload?.ok) {
        return {
          ok: false,
          error: payload?.error ?? "Role assignment denied.",
        };
      }
      await refreshFromSupabase();
      return { ok: true };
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

    const client = supabase;
    if (client && authUserId) {
      void client
        .from("notifications")
        .update({ read: true })
        .eq("user_id", authUserId)
        .eq("read", false)
        .then(({ error }) => {
          if (error) setSyncError(error.message);
        });
    }
  };

  const resetDemoData = () => {
    if (isSupabaseConfigured) return;
    try {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    privateProofCacheRef.current.clear();
    internalRecordsCacheRef.current.clear();
    ownItemIdsRef.current.clear();
    setState(createFreshDemoState());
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
        syncStatus,
        realtimeStatus: realtimeState,
        syncError,
        isSupabaseEnabled: isSupabaseConfigured,
        isSupabaseAuthenticated: Boolean(authUserId),
        refreshFromSupabase,
        signInWithSupabase,
        signUpWithSupabase,
        signOutSupabase,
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
