import { useEffect, useRef, useState } from "react";
import { useInView, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * CountUp — ReactBits-inspired scroll-triggered spring counter for archival metrics.
 */
interface CountUpProps {
  to: number;
  from?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export function CountUp({
  to,
  from = 0,
  prefix = "",
  suffix = "",
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();

  const motionVal = useMotionValue(prefersReducedMotion ? to : from);
  const springVal = useSpring(motionVal, { stiffness: 90, damping: 20, mass: 0.9 });
  const [display, setDisplay] = useState(prefersReducedMotion ? to : from);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(to);
      return;
    }
    if (inView) {
      motionVal.set(to);
    }
  }, [inView, to, motionVal, prefersReducedMotion]);

  useEffect(() => {
    const unsub = springVal.on("change", (latest) => {
      setDisplay(Math.round(latest));
    });
    return unsub;
  }, [springVal]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
