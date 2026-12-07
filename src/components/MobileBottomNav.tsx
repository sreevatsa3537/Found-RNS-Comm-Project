import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  QrCode,
  Search,
  Shield,
} from "lucide-react";
import { useFound } from "@/context/FoundContext";
import { cn } from "@/lib/utils";

/**
 * MobileBottomNav — Thumb-friendly archival navigation dock rendered strictly on
 * mobile viewports (< md) so students walking around RNSIT can explore, scan QR,
 * or log a found item one-handed without losing any desktop layout purity.
 */
export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { currentUser, notifications } = useFound();

  const unreadCount = notifications.filter(
    (n) => n.userId === currentUser.id && !n.read
  ).length;

  const items = [
    { to: "/explore", label: "Explore", icon: Search },
    { to: "/qr", label: "QR Hub", icon: QrCode },
    { to: "/report", label: "Report", icon: PlusCircle, primary: true },
    { to: "/dashboard", label: "Account", icon: LayoutDashboard, badge: unreadCount },
    { to: "/admin", label: "Desk", icon: Shield },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[#F3EDE0]/14 bg-[#0E1D18]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1.5 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.to ||
            (item.to === "/explore" && pathname.startsWith("/item/"));

          if (item.primary) {
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center justify-center py-1"
              >
                <span
                  className={cn(
                    "flex h-10 w-12 items-center justify-center rounded-xl transition-transform active:scale-95",
                    active
                      ? "bg-[#FAF7F0] text-[#142620]"
                      : "bg-[#E78368] text-[#12231D]"
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span className="mt-0.5 font-mono-code text-[9px] uppercase tracking-wider text-[#E78368]">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative flex min-h-[48px] flex-col items-center justify-center rounded-xl px-1 py-1 transition-colors",
                active ? "text-[#E78368]" : "text-[#9AA896] active:text-[#F3EDE0]"
              )}
            >
              <span className="relative">
                <Icon className="size-5" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1 -right-1.5 flex size-3.5 items-center justify-center rounded-full bg-[#E78368] font-mono-code text-[8px] font-bold text-[#12231D]">
                    {item.badge}
                  </span>
                ) : null}
              </span>
              <span className="mt-1 font-mono-code text-[9px] uppercase tracking-wider">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
