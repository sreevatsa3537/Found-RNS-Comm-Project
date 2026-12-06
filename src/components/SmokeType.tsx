import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * SmokeType — Headline that condenses out of drifting smoke, letter by letter.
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
    <h2 className={cn("relative inline-block leading-tight", className)} aria-label={text}>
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
              const driftX = ((idx % 5) - 2) * 7;
              const driftY = -18 - (idx % 3) * 8;
              const driftRotate = ((idx % 7) - 3) * 2.5;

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
                    scale: 1.35,
                    filter: "blur(14px)",
                  }}
                  whileInView={{
                    opacity: 1,
                    x: 0,
                    y: 0,
                    rotate: 0,
                    scale: 1,
                    filter: "blur(0px)",
                  }}
                  viewport={{ once: true, amount: 0.45 }}
                  transition={{
                    duration: 0.85,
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
  );
}
