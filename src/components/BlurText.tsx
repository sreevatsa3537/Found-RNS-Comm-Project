import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * BlurText — ReactBits-inspired word-by-word editorial blur-to-focus scroll reveal.
 */
interface BlurTextProps {
  text: string;
  as?: "h2" | "h3" | "p";
  className?: string;
  delayStep?: number;
}

export function BlurText({
  text,
  as = "h2",
  className,
  delayStep = 0.055,
}: BlurTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const words = text.split(" ");
  const Tag = as;

  if (prefersReducedMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag className={cn("leading-tight", className)} aria-label={text}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="inline-block mr-[0.26em] will-change-transform"
          initial={{ opacity: 0, y: 14, filter: "blur(9px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{
            duration: 0.55,
            delay: idx * delayStep,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
}
