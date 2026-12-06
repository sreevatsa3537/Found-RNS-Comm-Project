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
  ShieldCheck,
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
  const { items, claims } = useFound();
  const [qrTagName, setQrTagName] = useState("Laptop Sleeve · RNSIT");
  const [qrZone, setQrZone] = useState<string>("CSE Block");

  const recentFound = useMemo(
    () =>
      items
        .filter((i) => i.type === "found" && i.status !== "Closed/Withdrawn")
        .slice(0, 3),
    [items]
  );

  const stats = useMemo(() => {
    const activeFound = items.filter(
      (i) => i.type === "found" && i.status !== "Returned" && i.status !== "Closed/Withdrawn"
    ).length;
    const returned = items.filter((i) => i.status === "Returned").length;
    const activeClaims = claims.filter((c) => c.status !== "Rejected").length;
    return { activeFound, returned, activeClaims };
  }, [items, claims]);

  const qrUrl = `${window.location.origin}/report?type=found&tag=${encodeURIComponent(
    qrTagName
  )}&zone=${encodeURIComponent(qrZone)}`;

  return (
    <div className="forest-ledger-bg text-[#F3EDE0]">
      {/* Animated Architectural Topographic Contour Canvas (Zero Video, Zero Neon) */}
      <TopographicCanvas />

      {/* HERO SECTION */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-24 md:pt-20 md:pb-32">
        <div className="grid items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mb-4 font-mono-code text-xs uppercase tracking-[0.24em] text-[#9AA896]"
            >
              RNS Institute of Technology · Bengaluru · Campus Recovery Ledger
            </motion.p>

            {/* Massive Self-Writing Cursive Coral "Found" */}
            <CursiveFoundHero />

            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.5 }}
              className="mt-6 max-w-xl font-editorial text-3xl leading-[1.12] text-[#F3EDE0] sm:text-5xl"
            >
              Lost on campus? Let&apos;s bring it back with proof and care.
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.7 }}
              className="mt-5 max-w-lg text-base leading-relaxed text-[#C4CEC0]"
            >
              One centralized, searchable system for RNSIT students, faculty,
              and security desks—combining QR drop-point tags, rule-based match
              suggestions, private ownership claims, and audited handovers.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.85 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <Magnet>
                <Link to="/explore">
                  <Button size="lg">
                    <Search className="size-4" />
                    Explore Found Items
                  </Button>
                </Link>
              </Magnet>
              <Magnet strength={0.18}>
                <Link to="/report">
                  <Button size="lg" variant="outline">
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
              className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-[#F3EDE0]/12 pt-6"
            >
              <div>
                <p className="font-editorial text-3xl font-semibold text-[#E78368]">
                  <CountUp to={stats.activeFound} />
                </p>
                <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#9AA896]">
                  Waiting at Desks
                </p>
              </div>
              <div>
                <p className="font-editorial text-3xl font-semibold text-[#F3EDE0]">
                  <CountUp to={stats.activeClaims} />
                </p>
                <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#9AA896]">
                  Verified Claims
                </p>
              </div>
              <div>
                <p className="font-editorial text-3xl font-semibold text-[#F3EDE0]">
                  <CountUp to={stats.returned} />
                </p>
                <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#9AA896]">
                  Returned Confirmed
                </p>
              </div>
            </motion.div>
          </div>

          {/* Right Cream Archival Ledger Card */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.45 }}
            className="lg:col-span-5"
          >
            <div className="cream-paper-surface rounded-2xl border border-[#E5DCC9] p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#142620]/15 pb-4">
                <div>
                  <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#27463C]">
                    Live Campus Ledger
                  </p>
                  <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
                    Recent Turn-Ins
                  </h3>
                </div>
                <Badge variant="forest">{recentFound.length} Listed</Badge>
              </div>

              <div className="mt-4 space-y-3">
                {recentFound.map((item) => (
                  <Link
                    key={item.id}
                    to={`/item/${item.id}`}
                    className="block rounded-xl border border-[#142620]/10 bg-[#FAF7F0] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D66B4F]/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono-code text-[10px] font-medium text-[#B8543A]">
                          {item.id} · {item.category}
                        </p>
                        <p className="mt-0.5 font-medium text-[#142620]">
                          {item.title}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-[#27463C]">
                          <MapPin className="size-3.5 text-[#D66B4F]" />
                          {item.location}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#142620]/10 px-2.5 py-1 font-mono-code text-[10px] font-medium text-[#142620]">
                        {item.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#142620]/15 pt-4 text-xs text-[#27463C]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-[#D66B4F]" />
                  Private clues stay sealed
                </span>
                <Link
                  to="/explore"
                  className="font-semibold text-[#142620] underline decoration-[#E78368] underline-offset-4 hover:text-[#B8543A]"
                >
                  Open Directory
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* REACT BITS PRO: SMOKE TYPE SCROLL-REVEAL BAND */}
      <section className="forest-deep-band border-y border-[#F3EDE0]/10 py-24 md:py-28">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <p className="font-mono-code text-xs uppercase tracking-[0.25em] text-[#E78368]">
            Why Informal Lost &amp; Found Fails
          </p>

          <div className="mt-6">
            <SmokeType
              text="Things vanish between lectures. They shouldn't stay lost."
              className="font-editorial text-4xl font-semibold text-[#F3EDE0] sm:text-6xl"
            />
          </div>

          <ScrollReveal delay={0.2}>
            <p className="mx-auto mt-8 max-w-2xl text-base leading-relaxed text-[#B4BFB0]">
              WhatsApp forwards disappear in an hour, noticeboards go unread,
              and unverified claims lead to disputes. FOUND brings every block
              at RNSIT into one calm, accountable workflow.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* SCROLL-REVEALED 4-STAGE LIFECYCLE */}
      <section id="lifecycle" className="mx-auto max-w-6xl px-6 py-24">
        <div className="mb-14 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Accountable Recovery Protocol
            </p>
            <BlurText
              text="Finding an item is only step one."
              className="mt-2 font-editorial text-4xl font-semibold text-[#F3EDE0] sm:text-5xl"
            />
          </div>
          <ScrollReveal delay={0.1}>
            <p className="max-w-md text-sm leading-relaxed text-[#B4BFB0]">
              Built directly around our Handover Rule: approval authorizes
              collection, and only confirmed physical pickup closes the case.
            </p>
          </ScrollReveal>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {LIFECYCLE_STAGES.map((stage, idx) => (
            <ScrollReveal key={stage.step} delay={idx * 0.1}>
              <SpotlightCard className="flex h-full flex-col">
                <div className="flex items-center justify-between">
                  <span
                    className={`font-editorial text-4xl font-semibold ${stage.accent}`}
                  >
                    {stage.step}
                  </span>
                  <Badge variant="outline">{stage.status}</Badge>
                </div>
                <h3 className="mt-6 font-editorial text-2xl font-medium text-[#F3EDE0]">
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
        <ScrollReveal delay={0.15} className="mt-14">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {ITEM_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/explore?category=${encodeURIComponent(category)}`}
                className="rounded-full border border-[#F3EDE0]/16 bg-[#1A3028]/80 px-4 py-2 text-xs font-medium text-[#E5DCC9] transition-colors hover:border-[#E78368] hover:text-[#E78368]"
              >
                {category}
              </Link>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* CREAM PAPER BAND — INTERACTIVE CAMPUS QR INTEGRATION */}
      <section id="qr-stations" className="cream-paper-surface py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-12">
          <ScrollReveal className="lg:col-span-6">
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#B8543A]">
              QR Campus Integrations
            </p>
            <h2 className="mt-3 font-editorial text-4xl font-semibold text-[#142620] sm:text-5xl">
              Tag belongings without exposing your phone number.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#27463C]">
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
                  className="mt-1.5 w-full rounded-lg border border-[#142620]/20 bg-[#FAF7F0] px-4 py-2.5 text-sm text-[#142620] focus:border-[#D66B4F] focus:outline-none"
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
                  className="mt-1.5 w-full rounded-lg border border-[#142620]/20 bg-[#FAF7F0] px-4 py-2.5 text-sm text-[#142620] focus:border-[#D66B4F] focus:outline-none"
                >
                  {CAMPUS_ZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <Link to="/qr">
                  <Button variant="forest">
                    <QrCode className="size-4 text-[#E78368]" />
                    Open Printable QR Hub &amp; Station Posters
                  </Button>
                </Link>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.12} className="flex justify-center lg:col-span-6">
            <div className="w-full max-w-sm rounded-2xl border-2 border-[#142620] bg-[#142620] p-7 text-[#F3EDE0] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#F3EDE0]/15 pb-3">
                <span className="font-script text-3xl text-[#E78368]">Found</span>
                <span className="font-mono-code text-[10px] uppercase tracking-widest text-[#9AA896]">
                  RNSIT · QR TAG
                </span>
              </div>

              <div className="my-6 flex justify-center rounded-xl bg-[#FAF7F0] p-5">
                <QRCodeSVG
                  value={qrUrl}
                  size={176}
                  bgColor="#FAF7F0"
                  fgColor="#142620"
                  level="M"
                />
              </div>

              <p className="font-editorial text-2xl text-[#F3EDE0]">
                {qrTagName || "Unnamed Belonging"}
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-mono-code text-xs text-[#E78368]">
                <MapPin className="size-3.5" />
                Drop-off: {qrZone}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-[#B4BFB0]">
                <CheckCircle2 className="size-3.5 text-[#9AA896]" />
                Scan to report found anonymously via FOUND
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* CAMPUS GUIDELINES & RECOVERY FAQ (shadcn Accordion) */}
      <section
        id="guidelines"
        className="forest-deep-band border-y border-[#F3EDE0]/10 py-24"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-12">
          <ScrollReveal className="lg:col-span-5">
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Campus Recovery Guidelines
            </p>
            <BlurText
              text="Trust built into every handover."
              className="mt-2 font-editorial text-4xl font-semibold text-[#F3EDE0] sm:text-5xl"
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
      <section className="mx-auto max-w-6xl px-6 py-28 text-center">
        <p className="inline-flex items-center gap-2 font-mono-code text-xs uppercase tracking-[0.24em] text-[#9AA896]">
          <Sparkles className="size-3.5 text-[#E78368]" />
          Grab, stretch &amp; fling any letter
        </p>

        <div className="my-8 flex justify-center">
          <ElasticLettering
            text="Lost today. Found tomorrow."
            className="font-editorial text-5xl font-semibold text-[#F3EDE0] sm:text-7xl"
          />
        </div>

        <ScrollReveal>
          <p className="mx-auto max-w-lg text-base leading-relaxed text-[#B4BFB0]">
            Built for students, faculty, and campus security at RNSIT. Every
            logged report helps belongings find their way home faster.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Magnet>
              <Link to="/explore">
                <Button size="lg">Browse Campus Listings</Button>
              </Link>
            </Magnet>
            <Magnet strength={0.18}>
              <Link to="/report">
                <Button size="lg" variant="outline">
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
