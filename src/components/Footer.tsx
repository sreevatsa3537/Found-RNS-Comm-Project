import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="no-print border-t border-[#F3EDE0]/12 bg-[#0E1D18] pt-12 pb-24 md:py-12">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
        <div>
          <span className="font-script text-4xl text-[#E78368]">Found</span>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#9AA896]">
            Campus lost-and-found ledger for RNS Institute of Technology,
            Bengaluru. Built for privacy-first claims, QR stations, and
            confirmed physical handovers.
          </p>
        </div>

        <div className="space-y-2 text-xs text-[#B4BFB0]">
          <p className="font-mono-code text-[11px] uppercase tracking-widest text-[#F3EDE0]">
            Platform
          </p>
          <div className="flex flex-col gap-2 sm:gap-1.5">
            <Link to="/explore" className="hover:text-[#E78368]">
              Explore Campus Listings
            </Link>
            <Link to="/report" className="hover:text-[#E78368]">
              Report Lost or Found Item
            </Link>
            <Link to="/qr" className="hover:text-[#E78368]">
              QR Belonging Tags &amp; Posters
            </Link>
            <Link to="/dashboard" className="hover:text-[#E78368]">
              My Dashboard &amp; Claims
            </Link>
          </div>
        </div>

        <div className="space-y-2 text-xs text-[#B4BFB0]">
          <p className="font-mono-code text-[11px] uppercase tracking-widest text-[#F3EDE0]">
            Verification Principles
          </p>
          <p className="leading-relaxed text-[#9AA896]">
            Public cards never expose private ownership clues. A potential match
            is only a suggestion, and an item becomes{" "}
            <span className="text-[#F3EDE0]">Returned</span> only after physical
            collection is confirmed by an authorized custodian.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-[#F3EDE0]/10 px-4 pt-6 text-center text-[11px] text-[#9AA896] sm:flex-row sm:px-6 sm:text-left">
        <p>© 2026 FOUND — RNS Institute of Technology, Bengaluru</p>
        <p className="font-mono-code">Forest · Cream · Coral</p>
      </div>
    </footer>
  );
}
