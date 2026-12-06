import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";

const CURSIVE_STROKES = [
  // Expressive sweeping cursive "F" crest + descending calligraphy stem
  {
    id: "f-stem",
    d: "M 54 78 C 82 34, 146 20, 206 30 C 166 42, 124 44, 100 60 C 84 102, 68 158, 48 198 C 40 212, 22 208, 28 192 C 32 180, 46 178, 54 186",
    delay: 0.15,
    duration: 1.1,
    strokeWidth: 8,
  },
  // Graceful "F" crossbar
  {
    id: "f-bar",
    d: "M 58 124 C 92 114, 128 110, 152 112",
    delay: 1.2,
    duration: 0.35,
    strokeWidth: 5.5,
  },
  // Continuous connected calligraphy ligature: "o u n d"
  {
    id: "ound",
    d: "M 150 152 C 144 126, 174 112, 192 128 C 206 142, 194 174, 170 176 C 150 178, 146 154, 162 142 C 180 130, 204 160, 220 134 C 226 122, 220 152, 216 168 C 212 182, 234 180, 250 156 C 258 144, 266 126, 268 126 C 260 146, 256 172, 268 176 C 282 180, 296 156, 308 136 C 310 150, 304 172, 302 176 C 312 150, 334 122, 348 130 C 358 136, 348 166, 358 176 C 372 182, 392 154, 408 134 C 426 116, 448 126, 442 152 C 436 176, 408 182, 402 160 C 398 144, 418 122, 440 136 C 454 112, 472 58, 484 32 C 474 78, 452 146, 450 172 C 450 186, 474 180, 504 152",
    delay: 1.5,
    duration: 2.4,
    strokeWidth: 6.8,
  },
  // Delicate archival fountain-pen underline flourish
  {
    id: "flourish",
    d: "M 88 218 C 208 198, 356 196, 496 212",
    delay: 3.85,
    duration: 0.7,
    strokeWidth: 2.6,
  },
];

export function CursiveFoundHero() {
  const [replayKey, setReplayKey] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative inline-flex flex-col items-start select-none">
      <h1 className="sr-only">Found — RNSIT Campus Lost &amp; Found</h1>

      <svg
        key={replayKey}
        viewBox="0 0 536 240"
        className="w-[min(92vw,600px)] h-auto overflow-visible"
        role="img"
        aria-label="Found written continuously in coral cursive calligraphy"
      >
        <defs>
          <filter id="coral-ink-texture" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="0.85"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        {/* Faint ledger baseline */}
        <line
          x1="20"
          y1="180"
          x2="516"
          y2="180"
          stroke="rgba(243, 237, 224, 0.14)"
          strokeWidth="1"
          strokeDasharray="3 7"
        />

        {CURSIVE_STROKES.map((stroke) => (
          <motion.path
            key={stroke.id}
            d={stroke.d}
            fill="none"
            stroke="#E78368"
            strokeWidth={stroke.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#coral-ink-texture)"
            initial={
              prefersReducedMotion
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0.25 }
            }
            animate={{ pathLength: 1, opacity: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    pathLength: {
                      delay: stroke.delay,
                      duration: stroke.duration,
                      ease: [0.37, 0, 0.63, 1],
                    },
                    opacity: { delay: stroke.delay, duration: 0.2 },
                  }
            }
          />
        ))}
      </svg>

      {!prefersReducedMotion && (
        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="mt-1 inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-[0.22em] text-[#9AA896] transition-colors hover:text-[#E78368] cursor-pointer"
          aria-label="Replay cursive Found calligraphy animation"
        >
          <RotateCcw className="size-3" />
          Replay Ink
        </button>
      )}
    </div>
  );
}
