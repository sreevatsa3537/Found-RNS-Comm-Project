import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * CursiveFoundHero — Massive coral cursive "Found" that writes itself smoothly
 * like fountain-pen ink flowing across archival paper (using Pinyon Script with
 * a mobile-safe GPU-composited slanted ink-flow mask, subtle nib bead tracker,
 * and hand-drawn fountain-pen underline flourish).
 */
export function CursiveFoundHero({
  align = "left",
}: {
  align?: "left" | "center";
}) {
  const [replayKey, setReplayKey] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const writeDuration = 2.55;
  const isCentered = align === "center";
  const textX = isCentered ? 340 : 32;
  const textAnchor = isCentered ? "middle" : "start";

  const underlinePath = isCentered
    ? "M 110 206 C 250 186, 430 184, 578 200"
    : "M 48 206 C 202 186, 378 184, 544 200";

  const nibKeyframesX = isCentered
    ? [120, 215, 315, 410, 500, 582]
    : [54, 152, 252, 350, 444, 536];

  return (
    <div
      className={cn(
        "relative inline-flex max-w-full flex-col select-none",
        isCentered ? "items-center" : "items-start"
      )}
    >
      <h1 className="sr-only">Found — RNSIT Campus Lost &amp; Found</h1>

      <div
        key={replayKey}
        className="relative w-[min(94vw,660px)] max-w-full"
        role="img"
        aria-label="Found written continuously in terracotta coral cursive calligraphy"
      >
        {/* Base Layer: Ledger baseline, ghost trace & fountain-pen underline flourish */}
        <svg
          viewBox="0 0 680 240"
          className="block h-auto w-full overflow-visible"
          aria-hidden="true"
        >
          <line
            x1="24"
            y1="168"
            x2="656"
            y2="168"
            stroke="rgba(243, 237, 224, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 8"
          />

          <text
            x={textX}
            y="166"
            textAnchor={textAnchor}
            fontFamily="'Pinyon Script', cursive"
            fontSize="178"
            fill="none"
            stroke="rgba(231, 131, 104, 0.14)"
            strokeWidth="1"
          >
            Found
          </text>

          <motion.path
            d={underlinePath}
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
                      delay: writeDuration - 0.15,
                      duration: 0.72,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: { delay: writeDuration - 0.15, duration: 0.18 },
                  }
            }
          />
        </svg>

        {/* Ink-Flow Layer: CSS mask sweep clears 100% past "d" on mobile & desktop */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0",
            !prefersReducedMotion && "cursive-ink-reveal"
          )}
        >
          <svg
            viewBox="0 0 680 240"
            className="block h-auto w-full overflow-visible"
          >
            <defs>
              <filter
                id="coral-ink-edge"
                filterUnits="userSpaceOnUse"
                x="-40"
                y="-40"
                width="760"
                height="320"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.032"
                  numOctaves="2"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="0.65"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>

            <text
              x={textX}
              y="166"
              textAnchor={textAnchor}
              fontFamily="'Pinyon Script', cursive"
              fontSize="178"
              fill="#E78368"
              filter="url(#coral-ink-edge)"
            >
              Found
            </text>
          </svg>
        </div>

        {/* Moving fountain-pen nib ink glint during active writing */}
        {!prefersReducedMotion && (
          <svg
            viewBox="0 0 680 240"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 block h-auto w-full overflow-visible"
          >
            <motion.g
              initial={{ x: nibKeyframesX[0], y: 118, opacity: 0 }}
              animate={{
                x: nibKeyframesX,
                y: [114, 84, 138, 128, 136, 124],
                opacity: [0, 0.95, 0.9, 0.9, 0.85, 0],
              }}
              transition={{
                duration: writeDuration * 0.88,
                delay: 0.25,
                ease: [0.33, 0.04, 0.25, 1],
              }}
            >
              <circle r="4.5" fill="#FAF7F0" opacity="0.85" />
              <circle r="9" fill="#E78368" opacity="0.28" />
            </motion.g>
          </svg>
        )}
      </div>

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
