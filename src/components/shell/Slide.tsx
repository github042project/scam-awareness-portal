"use client";
/**
 * Sliding-window transition. Whenever `index` changes, the new content slides
 * in from the right (moving forward) or from the left (moving back).
 * Respects prefers-reduced-motion via the global CSS rule.
 */
import { useState } from "react";

export function Slide({ index, id, children, className = "" }: { index: number; id: string; children: React.ReactNode; className?: string }) {
  const [state, setState] = useState({ index, dir: "fwd" as "fwd" | "back" });
  // Derive the direction during render (React's recommended pattern for
  // "state from previous props") so the first frame already animates.
  if (index !== state.index) setState({ index, dir: index > state.index ? "fwd" : "back" });
  return (
    <div key={id} className={`${state.dir === "fwd" ? "animate-slide-fwd" : "animate-slide-back"} ${className}`}>
      {children}
    </div>
  );
}
