"use client";
/**
 * LearnBackground — a quiet, living backdrop for learner pages.
 *
 *   1. A fine dot grid that fades out towards the bottom of the screen.
 *   2. Two very soft brand-tinted glows that drift slowly (≈40s loop).
 *   3. On devices with a mouse, the dots near the pointer warm up to the
 *      brand red, like a torch moving over paper.
 *
 * Everything sits behind the content (z-index −1), never takes clicks,
 * and stays at ≤ 7% opacity so text contrast is unaffected. Motion stops
 * for prefers-reduced-motion, and the pointer effect is skipped on touch.
 */
import { useEffect, useRef } from "react";

export function LearnBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || calm) return;

    let frame = 0;
    let x = -1000;
    let y = -1000;
    const paint = () => {
      frame = 0;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      el.dataset.active = "1";
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => { delete el.dataset.active; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="learn-bg">
      <div className="learn-bg-glow" />
      <div className="learn-bg-dots" />
      <div className="learn-bg-torch" />
      <div className="learn-bg-grain" />
    </div>
  );
}
