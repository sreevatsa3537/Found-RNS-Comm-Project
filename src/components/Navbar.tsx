import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  Menu,
  Shield,
  UserCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFound } from "@/context/FoundContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { to: "/explore", label: "Explore" },
  { to: "/qr", label: "QR Hub" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/admin", label: "Custodian Desk" },
];

export function Navbar() {
  const { pathname } = useLocation();
  const { users, currentUser, switchDemoUser, notifications } = useFound();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = notifications.filter(
    (n) => n.userId === currentUser.id && !n.read
  ).length;

  return (
    <header className="sticky top-0 z-40 border-b border-[#F3EDE0]/12 bg-[#142620]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
        <Link to="/" className="flex items-baseline gap-2.5 shrink-0">
          <span className="font-script text-3xl leading-none text-[#E78368]">
            Found
          </span>
          <span className="font-mono-code text-[10px] uppercase tracking-[0.22em] text-[#9AA896]">
            RNSIT · BLR
          </span>
        </Link>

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
          {/* Demo Role Switcher for testing Student / Faculty / Custodian / Admin flows */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#F3EDE0]/16 bg-[#0E1D18] px-2.5 py-1.5">
            {currentUser.role === "admin" || currentUser.role === "custodian" ? (
              <Shield className="size-3.5 text-[#E78368]" />
            ) : (
              <UserCheck className="size-3.5 text-[#9AA896]" />
            )}
            <label htmlFor="role-switcher" className="sr-only">
              Active campus role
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
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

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

        <button
          type="button"
          className="rounded-lg border border-[#F3EDE0]/16 p-2 text-[#F3EDE0] md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#F3EDE0]/12 bg-[#0E1D18] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "py-1.5 text-sm font-medium",
                  pathname === link.to ? "text-[#E78368]" : "text-[#F3EDE0]"
                )}
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-2 border-t border-[#F3EDE0]/10">
              <p className="mb-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#9AA896]">
                Switch Active Account
              </p>
              <select
                value={currentUser.id}
                onChange={(e) => switchDemoUser(e.target.value)}
                className="w-full rounded-lg border border-[#F3EDE0]/18 bg-[#142620] px-3 py-2 font-mono-code text-xs text-[#F3EDE0]"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <Link to="/report" onClick={() => setMobileOpen(false)} className="pt-2">
              <Button className="w-full">Report an Item</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
