import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * SmokeType — Headline that condenses out of drifting atmospheric smoke, letter by letter.
 * Configured for React Bits Pro (`@reactbits-starter/smoke-type-tw`):
 * Run `npx shadcn@latest add @reactbits-starter/smoke-type-tw` with your
 * REACTBITS_LICENSE_KEY to swap in the upstream Pro registry build directly.
 */
interface SmokeTypeProps {
  text: string;
  className?: string;
  stagger?: number;
}

export default function SmokeType({
  text,
  className,
  stagger = 0.032,
}: SmokeTypeProps) {
  const prefersReducedMotion = useReducedMotion();
  const words = text.split(" ");

  let globalCharIndex = 0;

  return (
    <div className="relative inline-block max-w-full">
      {/* Subtle cream-and-sage atmospheric vapor wisps that dissipate as type condenses */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-3 -inset-y-5 -z-10 rounded-full sm:-inset-x-10 sm:-inset-y-6"
          style={{
            background:
              "radial-gradient(ellipse at 32% 50%, rgba(243,237,224,0.12), transparent 60%), radial-gradient(ellipse at 68% 45%, rgba(231,131,104,0.10), transparent 58%)",
            filter: "blur(24px)",
          }}
          initial={{ opacity: 0.9, scale: 1.12, y: 12 }}
          whileInView={{ opacity: 0.14, scale: 1, y: -14 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.9, ease: [0.22, 1, 0.36, 1] }}
        />
      )}

      <h2
        className={cn("relative inline-block leading-tight", className)}
        aria-label={text}
      >
        {words.map((word, wIdx) => {
          const letters = Array.from(word);
          return (
            <span
              key={`word-${wIdx}`}
              className="inline-block whitespace-nowrap mr-[0.26em]"
              aria-hidden="true"
            >
              {letters.map((char, cIdx) => {
                const idx = globalCharIndex++;
                const driftX = ((idx % 5) - 2) * 8;
                const driftY = -20 - (idx % 3) * 8;
                const driftRotate = ((idx % 7) - 3) * 3;

                if (prefersReducedMotion) {
                  return (
                    <span key={`c-${wIdx}-${cIdx}`} className="inline-block">
                      {char}
                    </span>
                  );
                }

                return (
                  <motion.span
                    key={`c-${wIdx}-${cIdx}`}
                    className="inline-block will-change-transform"
                    initial={{
                      opacity: 0,
                      x: driftX,
                      y: driftY,
                      rotate: driftRotate,
                      scale: 1.38,
                      filter: "blur(16px)",
                    }}
                    whileInView={{
                      opacity: 1,
                      x: 0,
                      y: 0,
                      rotate: 0,
                      scale: 1,
                      filter: "blur(0px)",
                    }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: 0.92,
                      delay: idx * stagger,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {char}
                  </motion.span>
                );
              })}
            </span>
          );
        })}
      </h2>
    </div>
  );
}
