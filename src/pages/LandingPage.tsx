import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowUpRight,
  CheckCircle2,
  MapPin,
  QrCode,
  Search,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CursiveFoundHero } from "@/components/CursiveFoundHero";
import { TopographicCanvas } from "@/components/TopographicCanvas";
import { CountUp } from "@/components/CountUp";
import { Magnet } from "@/components/Magnet";
import { BlurText } from "@/components/BlurText";
import ElasticLettering from "@/components/ElasticLettering";
import SmokeType from "@/components/SmokeType";
import { SpotlightCard } from "@/components/SpotlightCard";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useFound } from "@/context/FoundContext";
import { CAMPUS_ZONES, ITEM_CATEGORIES } from "@/types/found";

const LIFECYCLE_STAGES = [
  {
    step: "01",
    status: "Reported",
    title: "Log once, seal private proof",
    detail:
      "Public cards display only safe identifiers—category, zone, and time. Serial numbers, lock-screen notes, and personal clues stay sealed for custodians.",
    accent: "text-[#E78368]",
  },
  {
    step: "02",
    status: "Potential Match",
    title: "Rule-based matching surfaces leads",
    detail:
      "Category, keywords, color, campus block, and date proximity score likely pairs—always presented as suggestions, never automatic proof.",
    accent: "text-[#F3EDE0]",
  },
  {
    step: "03",
    status: "Approved for Handover",
    title: "Verified before any pickup",
    detail:
      "Owners submit private evidence. RNSIT security or moderators compare clues side-by-side and issue a 6-digit handover PIN upon approval.",
    accent: "text-[#E78368]",
  },
  {
    step: "04",
    status: "Returned",
    title: "Closed only at physical collection",
    detail:
      "Approval never equals return. An item turns Returned only after physical handover is confirmed at the desk, keeping separate audit trails.",
    accent: "text-[#9AA896]",
  },
];

const CAMPUS_GUIDELINES = [
  {
    id: "privacy",
    question: "Why aren't serial numbers or full ID photos shown publicly?",
    answer:
      "FOUND keeps sensitive identifying details sealed on every report. Public directory cards show only safe attributes (category, color, campus zone, date) so only the rightful owner can supply matching private evidence during claim verification.",
  },
  {
    id: "handover-rule",
    question: "What is the two-step Handover Rule?",
    answer:
      "When a custodian verifies your claim, the claim moves to 'Approved for Handover' and issues a 6-digit Handover PIN. The item is NOT marked 'Returned' until you collect it physically at the designated desk and the custodian confirms the PIN in person.",
  },
  {
    id: "matching",
    question: "Does a high Potential Match score confirm ownership?",
    answer:
      "No. Rule-based match suggestions compare category, keywords, color, campus zone, and date proximity to speed up discovery, but every suggestion requires formal claim submission and custodian review.",
  },
  {
    id: "qr-tags",
    question: "How do personal QR belonging tags protect my privacy?",
    answer:
      "Scanning a personal QR tag opens FOUND's pre-filled Report form referencing your belonging label and preferred campus drop-off desk—without exposing your phone number, hostel room, or personal email on the sticker.",
  },
];

export default function LandingPage() {
  const { items, claims, isSupabaseEnabled } = useFound();
  const [qrTagName, setQrTagName] = useState("Laptop Sleeve · RNSIT");
  const [qrZone, setQrZone] = useState<string>("CSE Block");

  const stats = useMemo(() => {
    const activeFound = items.filter(
      (i) =>
        i.type === "found" &&
        i.status !== "Returned" &&
        i.status !== "Closed/Withdrawn"
    ).length;
    const returned = items.filter((i) => i.status === "Returned").length;
    const activeClaims = claims.filter((c) => c.status !== "Rejected").length;
    return { activeFound, returned, activeClaims };
  }, [items, claims]);

  const qrUrl = `${window.location.origin}/report?type=found&tag=${encodeURIComponent(
    qrTagName
  )}&zone=${encodeURIComponent(qrZone)}`;

  return (
    <div className="forest-ledger-bg overflow-x-clip text-[#F3EDE0]">
      {/* Animated Architectural Topographic Contour Canvas (Zero Video, Zero Neon) */}
      <TopographicCanvas />

      {/* CENTERED HERO SECTION */}
      <section className="mx-auto max-w-5xl px-4 pt-10 pb-16 text-center sm:px-6 sm:pt-14 sm:pb-24 md:pt-20 md:pb-32">
        <div className="flex flex-col items-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-3 font-mono-code text-[10px] uppercase tracking-[0.18em] text-[#9AA896] sm:text-xs sm:tracking-[0.24em]"
          >
            RNS Institute of Technology · Bengaluru · Campus Recovery Ledger
          </motion.p>

          {/* Massive Self-Writing Cursive Coral "Found" */}
          <CursiveFoundHero align="center" />

          <motion.h2
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.5 }}
            className="mt-5 max-w-2xl font-editorial text-3xl leading-[1.12] text-[#F3EDE0] sm:mt-6 sm:text-5xl"
          >
            Lost on campus? Let&apos;s bring it back with proof and care.
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.7 }}
            className="mt-4 max-w-xl text-sm leading-relaxed text-[#C4CEC0] sm:mt-5 sm:text-base"
          >
            One centralized, searchable system for RNSIT students, faculty, and
            security desks—combining QR drop-point tags, rule-based match
            suggestions, private ownership claims, and audited handovers.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.85 }}
            className="mt-7 flex w-full max-w-sm flex-col items-stretch justify-center gap-3 sm:mt-8 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4"
          >
            <Magnet className="w-full sm:w-auto">
              <Link to="/explore" className="block w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  <Search className="size-4" />
                  Explore Found Items
                </Button>
              </Link>
            </Magnet>
            <Magnet strength={0.18} className="w-full sm:w-auto">
              <Link to="/report" className="block w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Report Lost or Found
                  <ArrowUpRight className="size-4" />
                </Button>
              </Link>
            </Magnet>
          </motion.div>

          {/* Archival Metric Strip with ReactBits CountUp */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 1.05 }}
            className="mt-10 grid w-full max-w-lg grid-cols-3 gap-3 border-t border-[#F3EDE0]/12 pt-6 sm:mt-12 sm:gap-6 sm:pt-7"
          >
            <div className="flex flex-col items-center">
              <p className="font-editorial text-2xl font-semibold text-[#E78368] sm:text-3xl">
                <CountUp to={stats.activeFound} />
              </p>
              <p className="font-mono-code text-[9px] uppercase tracking-wider text-[#9AA896] sm:text-[10px]">
                Waiting at Desks
              </p>
            </div>
            <div className="flex flex-col items-center">
              <p className="font-editorial text-2xl font-semibold text-[#F3EDE0] sm:text-3xl">
                <CountUp to={stats.activeClaims} />
              </p>
              <p className="font-mono-code text-[9px] uppercase tracking-wider text-[#9AA896] sm:text-[10px]">
                Visible Claims
              </p>
            </div>
            <div className="flex flex-col items-center">
              <p className="font-editorial text-2xl font-semibold text-[#F3EDE0] sm:text-3xl">
                <CountUp to={stats.returned} />
              </p>
              <p className="font-mono-code text-[9px] uppercase tracking-wider text-[#9AA896] sm:text-[10px]">
                Returned Confirmed
              </p>
            </div>
          </motion.div>

          {!isSupabaseEnabled && (
            <p className="mt-3 font-mono-code text-[10px] tracking-wider text-[#9AA896]/80">
              Sample demo dataset active · Connect Supabase for live RNSIT counts
            </p>
          )}
        </div>
      </section>

      {/* REACT BITS PRO: SMOKE TYPE SCROLL-REVEAL BAND */}
      <section className="forest-deep-band overflow-x-clip border-y border-[#F3EDE0]/10 py-18 sm:py-24 md:py-28">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <p className="font-mono-code text-[11px] uppercase tracking-[0.22em] text-[#E78368] sm:text-xs sm:tracking-[0.25em]">
            Why Informal Lost &amp; Found Fails
          </p>

          <div className="mt-5 sm:mt-6">
            <SmokeType
              text="Things vanish between lectures. They shouldn't stay lost."
              className="font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl md:text-6xl"
            />
          </div>

          <ScrollReveal delay={0.2}>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-[#B4BFB0] sm:mt-8 sm:text-base">
              WhatsApp forwards disappear in an hour, noticeboards go unread,
              and unverified claims lead to disputes. FOUND brings every block
              at RNSIT into one calm, accountable workflow.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* SCROLL-REVEALED 4-STAGE LIFECYCLE */}
      <section id="lifecycle" className="mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-14 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Accountable Recovery Protocol
            </p>
            <BlurText
              text="Finding an item is only step one."
              className="mt-2 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl"
            />
          </div>
          <ScrollReveal delay={0.1}>
            <p className="max-w-md text-sm leading-relaxed text-[#B4BFB0]">
              Built directly around our Handover Rule: approval authorizes
              collection, and only confirmed physical pickup closes the case.
            </p>
          </ScrollReveal>
        </div>

        <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-4">
          {LIFECYCLE_STAGES.map((stage, idx) => (
            <ScrollReveal key={stage.step} delay={idx * 0.08}>
              <SpotlightCard className="flex h-full flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-editorial text-4xl font-semibold ${stage.accent}`}
                  >
                    {stage.step}
                  </span>
                  <Badge variant="outline">{stage.status}</Badge>
                </div>
                <h3 className="mt-5 font-editorial text-2xl font-medium text-[#F3EDE0] sm:mt-6">
                  {stage.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#B4BFB0]">
                  {stage.detail}
                </p>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>

        {/* Category Filter Jump Strip */}
        <ScrollReveal delay={0.15} className="mt-10 sm:mt-14">
          <div className="no-scrollbar flex flex-nowrap items-center gap-2.5 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible">
            {ITEM_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/explore?category=${encodeURIComponent(category)}`}
                className="shrink-0 whitespace-nowrap rounded-full border border-[#F3EDE0]/16 bg-[#1A3028]/80 px-4 py-2.5 text-xs font-medium text-[#E5DCC9] transition-colors hover:border-[#E78368] hover:text-[#E78368] sm:py-2"
              >
                {category}
              </Link>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* CREAM PAPER BAND — INTERACTIVE CAMPUS QR INTEGRATION */}
      <section id="qr-stations" className="cream-paper-surface py-18 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:gap-12 sm:px-6 lg:grid-cols-12">
          <ScrollReveal className="lg:col-span-6">
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#B8543A]">
              QR Campus Integrations
            </p>
            <h2 className="mt-3 font-editorial text-3xl font-semibold text-[#142620] sm:text-5xl">
              Tag belongings without exposing your phone number.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#27463C] sm:text-base">
              Generate a privacy-safe QR tag for your laptop, bottle, or lab
              kit—or scan any RNSIT campus drop-point poster to open a
              pre-filled found report in seconds.
            </p>

            <div className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="landing-qr-label"
                  className="block font-mono-code text-[11px] uppercase tracking-wider text-[#142620]"
                >
                  Belonging Label
                </label>
                <input
                  id="landing-qr-label"
                  value={qrTagName}
                  onChange={(e) => setQrTagName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#142620]/20 bg-[#FAF7F0] px-4 py-2 text-base text-[#142620] focus:border-[#D66B4F] focus:outline-none sm:h-10 sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="landing-qr-zone"
                  className="block font-mono-code text-[11px] uppercase tracking-wider text-[#142620]"
                >
                  Preferred Handover Desk
                </label>
                <select
                  id="landing-qr-zone"
                  value={qrZone}
                  onChange={(e) => setQrZone(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#142620]/20 bg-[#FAF7F0] px-4 py-2 text-base text-[#142620] focus:border-[#D66B4F] focus:outline-none sm:h-10 sm:text-sm"
                >
                  {CAMPUS_ZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <Link to="/qr" className="block sm:inline-block">
                  <Button variant="forest" className="w-full sm:w-auto">
                    <QrCode className="size-4 text-[#E78368]" />
                    Open Printable QR Hub &amp; Station Posters
                  </Button>
                </Link>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.12} className="flex justify-center lg:col-span-6">
            <div className="w-full max-w-sm rounded-2xl border-2 border-[#142620] bg-[#142620] p-6 text-[#F3EDE0] shadow-2xl sm:p-7">
              <div className="flex items-center justify-between border-b border-[#F3EDE0]/15 pb-3">
                <span className="font-script text-3xl text-[#E78368]">Found</span>
                <span className="font-mono-code text-[10px] uppercase tracking-widest text-[#9AA896]">
                  RNSIT · QR TAG
                </span>
              </div>

              <div className="my-5 flex justify-center rounded-xl bg-[#FAF7F0] p-4 sm:my-6 sm:p-5">
                <QRCodeSVG
                  value={qrUrl}
                  size={168}
                  bgColor="#FAF7F0"
                  fgColor="#142620"
                  level="M"
                />
              </div>

              <p className="font-editorial text-2xl text-[#F3EDE0]">
                {qrTagName || "Unnamed Belonging"}
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-mono-code text-xs text-[#E78368]">
                <MapPin className="size-3.5 shrink-0" />
                Drop-off: {qrZone}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-[#B4BFB0]">
                <CheckCircle2 className="size-3.5 shrink-0 text-[#9AA896]" />
                Scan to report found anonymously via FOUND
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* CAMPUS GUIDELINES & RECOVERY FAQ (shadcn Accordion) */}
      <section
        id="guidelines"
        className="forest-deep-band border-y border-[#F3EDE0]/10 py-18 sm:py-24"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:gap-12 sm:px-6 lg:grid-cols-12">
          <ScrollReveal className="lg:col-span-5">
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Campus Recovery Guidelines
            </p>
            <BlurText
              text="Trust built into every handover."
              className="mt-2 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl"
            />
            <p className="mt-4 text-sm leading-relaxed text-[#B4BFB0]">
              Every report, claim, and physical return follows RNSIT&apos;s
              documented privacy and custody rules so belongings reach their
              true owners with zero guesswork.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-7">
            <Accordion defaultValue="privacy">
              {CAMPUS_GUIDELINES.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </ScrollReveal>
        </div>
      </section>

      {/* REACT BITS PRO: ELASTIC LETTERING INTERACTIVE CLOSING MANIFESTO */}
      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <p className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#9AA896] sm:text-xs sm:tracking-[0.24em]">
          <Sparkles className="size-3.5 text-[#E78368]" />
          Grab, stretch &amp; fling any letter
        </p>

        <div className="my-7 flex justify-center sm:my-8">
          <ElasticLettering
            text="Lost today. Found tomorrow."
            className="font-editorial text-4xl font-semibold text-[#F3EDE0] sm:text-6xl md:text-7xl"
          />
        </div>

        <ScrollReveal>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#B4BFB0] sm:text-base">
            Built for students, faculty, and campus security at RNSIT. Every
            logged report helps belongings find their way home faster.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:items-center sm:gap-4">
            <Magnet className="w-full sm:w-auto">
              <Link to="/explore" className="block w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  Browse Campus Listings
                </Button>
              </Link>
            </Magnet>
            <Magnet strength={0.18} className="w-full sm:w-auto">
              <Link to="/report" className="block w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Submit a Report
                </Button>
              </Link>
            </Magnet>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
