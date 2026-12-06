import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[72vh] items-center justify-center forest-ledger-bg px-6 py-20">
      <div className="max-w-lg text-center">
        <p className="font-mono-code text-xs uppercase tracking-[0.24em] text-[#E78368]">
          404 · Unlisted Campus Route
        </p>
        <h1 className="mt-3 font-editorial text-5xl font-semibold text-[#F3EDE0] sm:text-6xl">
          Even this page went missing.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#B4BFB0]">
          The route you opened isn&apos;t in the RNSIT recovery ledger. Head
          back to the main landing page or search active found items.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/">
            <Button>
              <ArrowLeft className="size-4" />
              Return Home
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline">
              <Search className="size-4" />
              Explore Listings
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
