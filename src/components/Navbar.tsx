import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Bell,
  LogIn,
  Menu,
  RefreshCw,
  Shield,
  UserCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useFound,
  type RealtimeState,
  type SyncStatus,
} from "@/context/FoundContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { to: "/explore", label: "Explore" },
  { to: "/qr", label: "QR Hub" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/admin", label: "Custodian Desk" },
];

function getSyncMeta(
  status: SyncStatus,
  realtimeStatus: RealtimeState,
  syncError: string | null
) {
  switch (status) {
    case "live":
      return {
        label: "Live",
        detail: "Database synced · Realtime subscribed",
        dotClass: "bg-[#8CB89C]",
        pillClass: "border-[#8CB89C]/30 bg-[#8CB89C]/10 text-[#D8E2D5]",
        title:
          "Connected to Supabase (database synced & Realtime subscribed) — click to refresh",
      };
    case "connecting":
      return {
        label: "Connecting",
        detail:
          realtimeStatus === "connecting"
            ? "Connecting Realtime channel…"
            : "Connecting to Supabase…",
        dotClass: "bg-[#E78368] animate-pulse",
        pillClass: "border-[#E78368]/30 bg-[#E78368]/10 text-[#F5C3B4]",
        title: "Waiting for database sync & Realtime subscription confirmation…",
      };
    case "degraded":
      return {
        label: "Degraded",
        detail:
          realtimeStatus === "disconnected"
            ? "Realtime disconnected — click to refresh"
            : syncError || "Sync error — click to retry",
        dotClass: "bg-[#E78368]",
        pillClass: "border-[#E78368]/35 bg-[#E78368]/12 text-[#F5C3B4]",
        title: `${syncError || "Supabase sync degraded"} — click to retry.`,
      };
    default:
      return {
        label: "Local Demo",
        detail: "Sample demo data (browser storage)",
        dotClass: "bg-[#9AA896]/70",
        pillClass: "border-[#F3EDE0]/14 bg-[#0E1D18]/80 text-[#9AA896]",
        title:
          "Running in explicit local demo mode with sample data (configure VITE_SUPABASE_URL for live backend)",
      };
  }
}

export function Navbar() {
  const { pathname } = useLocation();
  const {
    users,
    currentUser,
    switchDemoUser,
    notifications,
    syncStatus,
    realtimeStatus,
    syncError,
    isSupabaseEnabled,
    isSupabaseAuthenticated,
    refreshFromSupabase,
  } = useFound();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const unreadCount = notifications.filter(
    (n) => n.userId === currentUser.id && !n.read
  ).length;

  const syncMeta = getSyncMeta(syncStatus, realtimeStatus, syncError);

  const handleSyncClick = async () => {
    if (!isSupabaseEnabled || refreshing) return;
    setRefreshing(true);
    try {
      await refreshFromSupabase();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <header className="no-print safe-top sticky top-0 z-40 border-b border-[#F3EDE0]/12 bg-[#142620]/94 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-baseline gap-2 shrink-0 sm:gap-2.5"
          >
            <span className="font-script text-3xl leading-none text-[#E78368]">
              Found
            </span>
            <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#9AA896] sm:tracking-[0.22em]">
              RNSIT · BLR
            </span>
          </Link>

          {/* Honest Live/Connecting/Degraded/Local Demo Sync Pill */}
          {isSupabaseEnabled ? (
            <button
              type="button"
              onClick={handleSyncClick}
              title={syncMeta.title}
              aria-label={`Sync status: ${syncMeta.label}. Click to refresh.`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono-code text-[10px] tracking-wide transition-colors hover:border-[#E78368]/50 cursor-pointer",
                syncMeta.pillClass
              )}
            >
              {refreshing ? (
                <RefreshCw className="size-2.5 animate-spin text-[#E78368]" />
              ) : (
                <span className={cn("size-1.5 rounded-full", syncMeta.dotClass)} />
              )}
              <span>{syncMeta.label}</span>
            </button>
          ) : (
            <span
              title={syncMeta.title}
              aria-label={`Sync status: ${syncMeta.label}`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono-code text-[10px] tracking-wide",
                syncMeta.pillClass
              )}
            >
              <span className={cn("size-1.5 rounded-full", syncMeta.dotClass)} />
              <span>{syncMeta.label}</span>
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "text-sm font-medium transition-colors",
                  active
                    ? "text-[#E78368]"
                    : "text-[#D9D1C0] hover:text-[#F3EDE0]"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isSupabaseEnabled ? (
            isSupabaseAuthenticated ? (
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 rounded-lg border border-[#8CB89C]/25 bg-[#0E1D18] px-2.5 py-1.5 font-mono-code text-[11px] text-[#F3EDE0] transition-colors hover:border-[#E78368]/50"
                title={`Signed in via Supabase as ${currentUser.email}`}
              >
                {currentUser.role === "admin" ||
                currentUser.role === "custodian" ? (
                  <Shield className="size-3.5 text-[#E78368]" />
                ) : (
                  <UserCheck className="size-3.5 text-[#8CB89C]" />
                )}
                <span className="max-w-[140px] truncate">{currentUser.name}</span>
                <span className="text-[#9AA896]">({currentUser.role})</span>
              </Link>
            ) : (
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18] px-3 py-1.5 font-mono-code text-[11px] text-[#F3EDE0] transition-colors hover:border-[#E78368]/50"
              >
                <LogIn className="size-3.5 text-[#E78368]" />
                Sign In
              </Link>
            )
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#F3EDE0]/16 bg-[#0E1D18] px-2.5 py-1.5">
              {currentUser.role === "admin" ||
              currentUser.role === "custodian" ? (
                <Shield className="size-3.5 text-[#E78368]" />
              ) : (
                <UserCheck className="size-3.5 text-[#9AA896]" />
              )}
              <label htmlFor="role-switcher" className="sr-only">
                Active local demo role
              </label>
              <select
                id="role-switcher"
                value={currentUser.id}
                onChange={(e) => switchDemoUser(e.target.value)}
                className="bg-transparent font-mono-code text-[11px] text-[#F3EDE0] focus:outline-none cursor-pointer"
              >
                {users.map((u) => (
                  <option
                    key={u.id}
                    value={u.id}
                    className="bg-[#142620] text-[#F3EDE0]"
                  >
                    Demo: {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          <Link
            to="/dashboard"
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative rounded-lg border border-[#F3EDE0]/14 p-2 text-[#D9D1C0] hover:border-[#E78368]/50 hover:text-[#F3EDE0]"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-[#E78368] font-mono-code text-[10px] font-bold text-[#12231D]">
                {unreadCount}
              </span>
            )}
          </Link>

          <Link to="/report">
            <Button size="sm">
              Report Item
              <ArrowUpRight className="size-3.5" />
            </Button>
          </Link>
        </div>

        {/* Mobile Quick Actions */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative flex size-10 items-center justify-center rounded-lg border border-[#F3EDE0]/16 text-[#D9D1C0]"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-[#E78368] font-mono-code text-[9px] font-bold text-[#12231D]">
                {unreadCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-lg border border-[#F3EDE0]/16 text-[#F3EDE0] cursor-pointer"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#F3EDE0]/12 bg-[#0E1D18] md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm font-medium transition-colors",
                    pathname === link.to
                      ? "bg-[#E78368]/12 text-[#E78368]"
                      : "text-[#F3EDE0] active:bg-[#F3EDE0]/8"
                  )}
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="size-3.5 opacity-60" />
                </Link>
              ))}

              {/* Mobile Sync Status Strip */}
              <div className="mt-2 flex items-center justify-between rounded-xl border border-[#F3EDE0]/10 bg-[#142620]/70 px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn("size-2 shrink-0 rounded-full", syncMeta.dotClass)}
                  />
                  <div className="min-w-0">
                    <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#F3EDE0]">
                      Sync: {syncMeta.label}
                    </p>
                    <p className="truncate text-[11px] text-[#9AA896]">
                      {syncMeta.detail}
                    </p>
                  </div>
                </div>
                {isSupabaseEnabled && (
                  <button
                    type="button"
                    onClick={handleSyncClick}
                    className="ml-2 shrink-0 rounded-lg border border-[#F3EDE0]/16 px-2.5 py-1 font-mono-code text-[10px] text-[#F3EDE0] cursor-pointer"
                  >
                    {refreshing ? "Syncing…" : "Refresh"}
                  </button>
                )}
              </div>

              <div className="mt-2 border-t border-[#F3EDE0]/10 pt-3">
                {isSupabaseEnabled ? (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl border border-[#F3EDE0]/18 bg-[#142620] px-3 py-2.5 text-xs text-[#F3EDE0]"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {isSupabaseAuthenticated ? (
                        <UserCheck className="size-3.5 shrink-0 text-[#8CB89C]" />
                      ) : (
                        <LogIn className="size-3.5 shrink-0 text-[#E78368]" />
                      )}
                      <span className="truncate">
                        {isSupabaseAuthenticated
                          ? `${currentUser.name} (${currentUser.role})`
                          : "Sign in with @rnsit.ac.in"}
                      </span>
                    </span>
                    <span className="font-mono-code text-[10px] text-[#E78368]">
                      Account
                    </span>
                  </Link>
                ) : (
                  <>
                    <p className="mb-1.5 flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#9AA896]">
                      {currentUser.role === "admin" ||
                      currentUser.role === "custodian" ? (
                        <Shield className="size-3 text-[#E78368]" />
                      ) : (
                        <UserCheck className="size-3 text-[#9AA896]" />
                      )}
                      Switch Local Demo Account
                    </p>
                    <select
                      aria-label="Switch local demo account"
                      value={currentUser.id}
                      onChange={(e) => {
                        switchDemoUser(e.target.value);
                        setMobileOpen(false);
                      }}
                      className="h-11 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#142620] px-3 font-mono-code text-sm text-[#F3EDE0]"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          Demo: {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>

              <Link
                to="/report"
                onClick={() => setMobileOpen(false)}
                className="pt-3"
              >
                <Button size="lg" className="w-full">
                  Report Lost or Found
                  <ArrowUpRight className="size-4" />
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
