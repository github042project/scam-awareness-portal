"use client";
/** Lightweight CSS confetti burst for success moments (respects reduced motion). */
import { useMemo } from "react";

export function Confetti({ pieces = 40 }: { pieces?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.4,
        color: ["var(--brand-primary)", "#FFC93C", "var(--brand-correct)", "#2A2A2A", "#5BB6FF"][i % 5],
        size: 6 + Math.random() * 6,
      })),
    [pieces],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          className="absolute top-0 block rounded-sm"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size * 0.5,
            background: b.color,
            animation: `confetti-fall ${b.dur}s ${b.delay}s ease-in forwards`,
          }}
        />
      ))}
    </div>
  );
}
