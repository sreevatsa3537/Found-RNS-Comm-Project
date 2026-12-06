import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * SmoothScroll — Weighted, frame-rate-independent inertial wheel/trackpad scrolling.
 * Gives vertical trackpad swipes a subtle (~4-5%) damped glide and heavier editorial
 * resistance without hijacking pinch-zoom, horizontal swipes, dialogs, or reduced-motion.
 */
const WHEEL_MULTIPLIER = 0.72;
const DAMPING_LAMBDA = 6.8;
const SETTLE_EPSILON = 0.35;

function canScrollWithinTarget(target: EventTarget | null, deltaY: number): boolean {
  let node = target instanceof HTMLElement ? target : null;

  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollable =
      overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";

    if (isScrollable && node.scrollHeight > node.clientHeight + 1) {
      const atTop = node.scrollTop <= 0;
      const atBottom =
        node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
      if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) {
        return true;
      }
    }

    // If inside an active modal dialog, always let the dialog handle scroll
    if (node.getAttribute("role") === "dialog") {
      return true;
    }

    node = node.parentElement;
  }

  return false;
}

function normalizeWheelDelta(e: WheelEvent): number {
  if (e.deltaMode === 1) return e.deltaY * 24;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight;
  return e.deltaY;
}

export function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotionQuery.matches) return;

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let lastProgrammaticY = window.scrollY;
    let rafId: number | null = null;
    let lastTime = 0;

    const getMaxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    };

    const tick = (now: number) => {
      if (lastTime === 0) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const maxScroll = getMaxScroll();
      targetY = Math.max(0, Math.min(maxScroll, targetY));

      const factor = 1 - Math.exp(-DAMPING_LAMBDA * dt);
      currentY += (targetY - currentY) * factor;

      if (Math.abs(targetY - currentY) <= SETTLE_EPSILON) {
        currentY = targetY;
        lastProgrammaticY = currentY;
        window.scrollTo({ top: currentY, behavior: "instant" as ScrollBehavior });
        stopLoop();
        return;
      }

      lastProgrammaticY = currentY;
      window.scrollTo({ top: currentY, behavior: "instant" as ScrollBehavior });
      rafId = window.requestAnimationFrame(tick);
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      const rawDelta = normalizeWheelDelta(e);
      if (rawDelta === 0) return;

      if (canScrollWithinTarget(e.target, rawDelta)) return;

      e.preventDefault();

      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }

      const maxScroll = getMaxScroll();
      targetY = Math.max(
        0,
        Math.min(maxScroll, targetY + rawDelta * WHEEL_MULTIPLIER)
      );

      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Keep synced when user drags scrollbar, uses keyboard arrows/PageDown, or touches screen
    const handleNativeScroll = () => {
      if (Math.abs(window.scrollY - lastProgrammaticY) > 2) {
        currentY = window.scrollY;
        targetY = window.scrollY;
        lastProgrammaticY = window.scrollY;
        stopLoop();
      }
    };

    const handleInterrupt = () => {
      stopLoop();
      currentY = window.scrollY;
      targetY = window.scrollY;
      lastProgrammaticY = window.scrollY;
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("scroll", handleNativeScroll, { passive: true });
    window.addEventListener("touchstart", handleInterrupt, { passive: true });
    window.addEventListener("mousedown", handleInterrupt, { passive: true });

    return () => {
      stopLoop();
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("scroll", handleNativeScroll);
      window.removeEventListener("touchstart", handleInterrupt);
      window.removeEventListener("mousedown", handleInterrupt);
    };
  }, [pathname]);

  return null;
}
