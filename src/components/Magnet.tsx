import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Magnet — ReactBits-inspired tactile magnetic wrapper for primary buttons & triggers.
 * Uses magnetic hover pull on fine pointers (mouse/trackpad) and crisp press feedback on touch.
 */
interface MagnetProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export function Magnet({
  children,
  className,
  strength = 0.24,
}: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !ref.current) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-14, Math.min(14, dx)),
      y: Math.max(-10, Math.min(10, dy)),
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={prefersReducedMotion ? undefined : offset}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
      transition={{ type: "spring", stiffness: 260, damping: 18, mass: 0.6 }}
      className={cn("inline-block", className)}
    >
      {children}
    </motion.div>
  );
}
