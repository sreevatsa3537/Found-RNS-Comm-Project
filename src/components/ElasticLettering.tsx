import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * ElasticLettering — Interactive grab, stretch & fling headline (desktop mouse + mobile touch).
 * Configured for React Bits Pro (`@reactbits-starter/elastic-lettering-tw`):
 * Run `npx shadcn@latest add @reactbits-starter/elastic-lettering-tw` with your
 * REACTBITS_LICENSE_KEY to swap in the upstream Pro registry build directly.
 */
interface ElasticLetteringProps {
  text: string;
  className?: string;
  maxStretch?: number;
}

interface Vec2 {
  x: number;
  y: number;
}

export default function ElasticLettering({
  text,
  className,
  maxStretch = 88,
}: ElasticLetteringProps) {
  const prefersReducedMotion = useReducedMotion();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState<Vec2>({ x: 0, y: 0 });
  const [flingVelocity, setFlingVelocity] = useState<Vec2>({ x: 0, y: 0 });

  const originRef = useRef<Vec2>({ x: 0, y: 0 });
  const lastMoveRef = useRef<{ x: number; y: number; time: number }>({
    x: 0,
    y: 0,
    time: 0,
  });

  const chars = Array.from(text);

  const clamp = (val: number, limit: number) =>
    Math.max(-limit, Math.min(limit, val));

  const getEffectiveStretch = () =>
    typeof window !== "undefined" && window.innerWidth < 640
      ? Math.min(maxStretch, 56)
      : maxStretch;

  const handlePointerDown = (
    e: React.PointerEvent<HTMLSpanElement>,
    index: number
  ) => {
    if (prefersReducedMotion) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    originRef.current = { x: e.clientX, y: e.clientY };
    lastMoveRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
    setFlingVelocity({ x: 0, y: 0 });
    setDragIndex(index);
    setDragOffset({ x: 0, y: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (dragIndex === null || prefersReducedMotion) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastMoveRef.current.time);
    const vx = ((e.clientX - lastMoveRef.current.x) / dt) * 180;
    const vy = ((e.clientY - lastMoveRef.current.y) / dt) * 180;
    lastMoveRef.current = { x: e.clientX, y: e.clientY, time: now };

    const limit = getEffectiveStretch();
    const rawX = e.clientX - originRef.current.x;
    const rawY = e.clientY - originRef.current.y;
    const dx = clamp(rawX * 0.88, limit);
    const dy = clamp(rawY * 0.88, limit);

    setFlingVelocity({
      x: clamp(vx, 320),
      y: clamp(vy, 320),
    });
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = () => {
    if (dragIndex === null) return;
    setDragIndex(null);
    setDragOffset({ x: 0, y: 0 });
  };

  const stretchMagnitude = Math.hypot(dragOffset.x, dragOffset.y);
  const limit = getEffectiveStretch();

  return (
    <div
      className={cn(
        "relative inline-flex max-w-full flex-wrap justify-center select-none touch-pan-y",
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
        let scaleX = 1;
        let scaleY = 1;
        let skewX = 0;

        if (dragIndex !== null && !prefersReducedMotion) {
          const dist = Math.abs(i - dragIndex);
          // Smooth elastic-band Gaussian falloff across neighboring letters
          const influence = Math.exp(-(dist * dist) / 8.5);
          x = dragOffset.x * influence;
          y = dragOffset.y * influence;
          rotate = (dragOffset.x / limit) * 15 * influence;
          skewX = -(dragOffset.x / limit) * 10 * influence;
          scaleY = 1 + (Math.abs(dragOffset.y) / limit) * 0.26 * influence;
          scaleX = 1 + (Math.abs(dragOffset.x) / limit) * 0.14 * influence;
        }

        const isActive = dragIndex === i;

        return (
          <motion.span
            key={`${char}-${i}`}
            onPointerDown={(e) => handlePointerDown(e, i)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            animate={{ x, y, rotate, scaleX, scaleY, skewX }}
            transition={
              dragIndex !== null
                ? { type: "tween", duration: 0.035 }
                : {
                    type: "spring",
                    stiffness: 350,
                    damping: 11,
                    mass: 0.85,
                    velocity:
                      Math.hypot(flingVelocity.x, flingVelocity.y) > 20
                        ? flingVelocity.x * 0.6
                        : 0,
                  }
            }
            whileHover={
              prefersReducedMotion
                ? undefined
                : { y: -5, color: "#E78368", transition: { duration: 0.16 } }
            }
            className={cn(
              "relative inline-block touch-none cursor-grab active:cursor-grabbing will-change-transform",
              isActive && "text-[#E78368]"
            )}
          >
            {char}
            {/* Subtle warm coral elastic tension filament while actively stretched */}
            {isActive && stretchMagnitude > 10 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 bottom-0 h-1 w-1 -translate-x-1/2 rounded-full bg-[#E78368]/70"
              />
            )}
          </motion.span>
        );
      })}
    </div>
  );
}
