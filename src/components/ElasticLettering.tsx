import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * ElasticLettering — Interactive grab, stretch & fling headline.
 * Configured for React Bits Pro (`@reactbits-starter/elastic-lettering-tw`):
 * Run `npx shadcn@latest add @reactbits-starter/elastic-lettering-tw` with your
 * REACTBITS_LICENSE_KEY to swap in the upstream Pro registry build directly.
 */
interface ElasticLetteringProps {
  text: string;
  className?: string;
  maxStretch?: number;
}

interface Offset {
  x: number;
  y: number;
}

export default function ElasticLettering({
  text,
  className,
  maxStretch = 78,
}: ElasticLetteringProps) {
  const prefersReducedMotion = useReducedMotion();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState<Offset>({ x: 0, y: 0 });
  const originRef = useRef<Offset>({ x: 0, y: 0 });

  const chars = Array.from(text);

  const clamp = (val: number, limit: number) =>
    Math.max(-limit, Math.min(limit, val));

  const handlePointerDown = (
    e: React.PointerEvent<HTMLSpanElement>,
    index: number
  ) => {
    if (prefersReducedMotion) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    originRef.current = { x: e.clientX, y: e.clientY };
    setDragIndex(index);
    setDragOffset({ x: 0, y: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (dragIndex === null || prefersReducedMotion) return;
    const dx = clamp(e.clientX - originRef.current.x, maxStretch);
    const dy = clamp(e.clientY - originRef.current.y, maxStretch);
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = () => {
    setDragIndex(null);
    setDragOffset({ x: 0, y: 0 });
  };

  return (
    <div
      className={cn(
        "inline-flex flex-wrap justify-center select-none touch-none",
        className
      )}
      aria-label={text}
    >
      {chars.map((char, i) => {
        if (char === " ") {
          return (
            <span key={`space-${i}`} className="inline-block w-[0.32em]">
              &nbsp;
            </span>
          );
        }

        let x = 0;
        let y = 0;
        let rotate = 0;
        let scaleY = 1;

        if (dragIndex !== null && !prefersReducedMotion) {
          const dist = Math.abs(i - dragIndex);
          // Smooth elastic band falloff across neighboring letters
          const influence = Math.exp(-(dist * dist) / 7.5);
          x = dragOffset.x * influence;
          y = dragOffset.y * influence;
          rotate = (dragOffset.x / maxStretch) * 14 * influence;
          scaleY = 1 + (Math.abs(dragOffset.y) / maxStretch) * 0.22 * influence;
        }

        const isActive = dragIndex === i;

        return (
          <motion.span
            key={`${char}-${i}`}
            onPointerDown={(e) => handlePointerDown(e, i)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            animate={{ x, y, rotate, scaleY }}
            transition={
              dragIndex !== null
                ? { type: "tween", duration: 0.04 }
                : {
                    type: "spring",
                    stiffness: 420,
                    damping: 13,
                    mass: 0.75,
                  }
            }
            whileHover={
              prefersReducedMotion
                ? undefined
                : { y: -4, color: "#E78368", transition: { duration: 0.15 } }
            }
            className={cn(
              "inline-block cursor-grab active:cursor-grabbing will-change-transform",
              isActive && "text-[#E78368]"
            )}
          >
            {char}
          </motion.span>
        );
      })}
    </div>
  );
}
