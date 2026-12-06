import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

/**
 * TopographicCanvas — Animated archival campus contour lines rendered on HTML5 Canvas.
 * Replaces looping background videos with a low-contrast botanical/cartographic pattern
 * in cream and subtle terracotta coral over deep forest ground.
 */
export function TopographicCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const bands = 9;
      const spacing = height / (bands + 1);
      const stepX = 28;

      for (let i = 0; i < bands; i++) {
        const baseY = spacing * (i + 1);
        const isCoral = i === 2 || i === 6;

        ctx.beginPath();
        for (let x = -stepX; x <= width + stepX; x += stepX) {
          const waveA = Math.sin(x * 0.0032 + t * 0.00028 + i * 0.85) * 26;
          const waveB = Math.cos(x * 0.0017 - t * 0.00019 + i * 1.4) * 16;
          const y = baseY + waveA + waveB;
          if (x === -stepX) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.strokeStyle = isCoral
          ? "rgba(231, 131, 104, 0.085)"
          : "rgba(243, 237, 224, 0.048)";
        ctx.lineWidth = isCoral ? 1.15 : 0.9;
        ctx.stroke();
      }

      // Subtle compass survey rings
      ctx.save();
      ctx.setLineDash([4, 9]);
      ctx.strokeStyle = "rgba(243, 237, 224, 0.045)";
      ctx.lineWidth = 0.85;
      const cx = width * 0.82;
      const cy = height * 0.28;
      [88, 152, 228].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r + Math.sin(t * 0.0004 + idx) * 3, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
    };

    resize();
    window.addEventListener("resize", resize);

    if (prefersReducedMotion) {
      drawFrame(0);
      return () => {
        window.removeEventListener("resize", resize);
      };
    }

    const loop = (now: number) => {
      drawFrame(now);
      animId = window.requestAnimationFrame(loop);
    };
    animId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 -z-10"
    />
  );
}
