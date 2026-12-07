import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * CursiveFoundHero — Massive coral cursive "Found" that writes itself smoothly
 * like fountain-pen ink flowing across archival paper (using Pinyon Script with
 * a slanted calligraphic ink-flow mask, subtle nib bead tracker, and hand-drawn
 * fountain-pen underline flourish).
 */
export function CursiveFoundHero({
  align = "left",
}: {
  align?: "left" | "center";
}) {
  const [replayKey, setReplayKey] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const writeDuration = 2.65;
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "relative inline-flex max-w-full flex-col select-none",
        isCentered ? "items-center" : "items-start"
      )}
    >
      <h1 className="sr-only">Found — RNSIT Campus Lost &amp; Found</h1>

      <svg
        key={replayKey}
        viewBox="0 0 600 228"
        className="w-[min(92vw,660px)] max-w-full h-auto overflow-visible"
        role="img"
        aria-label="Found written continuously in terracotta coral cursive calligraphy"
      >
        <defs>
          {/* Subtle organic paper-ink edge filter */}
          <filter id="coral-ink-edge" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.032"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="0.7"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          {/* Soft angled calligraphy mask so Pinyon Script writes itself continuously */}
          <linearGradient id="ink-sweep-feather" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="90%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>

          <mask id="cursive-write-mask">
            <rect width="600" height="228" fill="black" />
            <motion.g
              initial={prefersReducedMotion ? { x: 0 } : { x: -610 }}
              animate={{ x: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: writeDuration,
                      delay: 0.15,
                      ease: [0.33, 0.04, 0.25, 1],
                    }
              }
            >
              {/* Slanted -18deg mask matches copperplate cursive pen angle */}
              <polygon
                points="-40,-20 625,-20 560,250 -105,250"
                fill="url(#ink-sweep-feather)"
              />
            </motion.g>
          </mask>
        </defs>

        {/* Faint archival ledger baseline */}
        <line
          x1="16"
          y1="166"
          x2="564"
          y2="166"
          stroke="rgba(243, 237, 224, 0.14)"
          strokeWidth="1"
          strokeDasharray="3 8"
        />

        {/* Delicate ghost guide trace before ink dries */}
        <text
          x="18"
          y="164"
          fontFamily="'Pinyon Script', cursive"
          fontSize="182"
          fill="none"
          stroke="rgba(231, 131, 104, 0.13)"
          strokeWidth="1"
        >
          Found
        </text>

        {/* Self-writing coral calligraphic wordmark */}
        <g mask="url(#cursive-write-mask)" filter="url(#coral-ink-edge)">
          <text
            x="18"
            y="164"
            fontFamily="'Pinyon Script', cursive"
            fontSize="182"
            fill="#E78368"
          >
            Found
          </text>
        </g>

        {/* Moving fountain-pen nib ink glint during active writing */}
        {!prefersReducedMotion && (
          <motion.g
            initial={{ x: 46, y: 120, opacity: 0 }}
            animate={{
              x: [46, 132, 224, 320, 412, 502],
              y: [112, 82, 136, 128, 134, 142],
              opacity: [0, 0.95, 0.9, 0.9, 0.85, 0],
            }}
            transition={{
              duration: writeDuration,
              delay: 0.15,
              ease: [0.33, 0.04, 0.25, 1],
            }}
          >
            <circle r="4.5" fill="#FAF7F0" opacity="0.85" />
            <circle r="9" fill="#E78368" opacity="0.28" />
          </motion.g>
        )}

        {/* Continuous fountain-pen underline flourish drawn right after "Found" */}
        <motion.path
          d="M 52 204 C 194 184, 360 182, 520 198"
          fill="none"
          stroke="#E78368"
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={
            prefersReducedMotion
              ? { pathLength: 1, opacity: 0.85 }
              : { pathLength: 0, opacity: 0 }
          }
          animate={{ pathLength: 1, opacity: 0.85 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  pathLength: {
                    delay: writeDuration + 0.05,
                    duration: 0.72,
                    ease: [0.22, 1, 0.36, 1],
                  },
                  opacity: { delay: writeDuration + 0.05, duration: 0.18 },
                }
          }
        />
      </svg>

      {!prefersReducedMotion && (
        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="no-print mt-1 inline-flex min-h-[36px] items-center gap-1.5 px-2 font-mono-code text-[11px] uppercase tracking-[0.22em] text-[#9AA896] transition-colors hover:text-[#E78368] cursor-pointer"
          aria-label="Replay cursive Found calligraphy animation"
        >
          <RotateCcw className="size-3" />
          Replay Ink
        </button>
      )}
    </div>
  );
}
