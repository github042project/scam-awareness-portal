/**
 * Doodles — hand-drawn monochrome accents that animate in (draw-on strokes,
 * twinkling sparkles, drifting loops). Decorative only: aria-hidden, no clicks.
 * Classes (.doodle-draw / .doodle-twinkle / .doodle-drift / .doodle-spin) and
 * their keyframes live in globals.css and respect prefers-reduced-motion.
 */

const stroke = { stroke: "currentColor", fill: "none", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** A rough hand-drawn underline that draws itself under a heading. */
export function Underline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 16" className={className} aria-hidden role="presentation" preserveAspectRatio="none">
      <path d="M4 10 C 50 3, 90 15, 130 7 S 200 4, 216 9" pathLength={1} className="doodle-draw" {...stroke} strokeWidth={3} />
    </svg>
  );
}

/** A four-point sparkle that twinkles. */
export function Sparkle({ className, variant = "" }: { className?: string; variant?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden role="presentation">
      <path d="M12 2 C 12.8 8, 16 11.2, 22 12 C 16 12.8, 12.8 16, 12 22 C 11.2 16, 8 12.8, 2 12 C 8 11.2, 11.2 8, 12 2 Z" className={`doodle-twinkle ${variant}`} fill="currentColor" />
    </svg>
  );
}

/** A looping squiggle. */
export function Loop({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 32" className={className} aria-hidden role="presentation">
      <path d="M4 20 C 10 4, 24 4, 24 16 C 24 26, 12 26, 16 16 C 20 6, 38 6, 44 20" pathLength={1} className="doodle-draw d2" {...stroke} />
    </svg>
  );
}

/** A small curved arrow that draws in. */
export function ArrowDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden role="presentation">
      <path d="M6 30 C 10 14, 26 8, 34 12" pathLength={1} className="doodle-draw" {...stroke} />
      <path d="M26 10 L 35 11 L 31 19" pathLength={1} className="doodle-draw d2" {...stroke} />
    </svg>
  );
}

/** A dashed circle that slowly spins. */
export function Orbit({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden role="presentation">
      <circle cx="24" cy="24" r="20" {...stroke} strokeDasharray="2 7" className="doodle-spin" />
    </svg>
  );
}

/** Decorative cluster for the lesson hero (positioned by the caller's relative box). */
export function HeroDoodles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden text-ink/35">
      <Sparkle className="doodle-drift absolute right-[18%] top-5 h-4 w-4" />
      <Sparkle variant="t2" className="absolute right-[7%] top-16 h-3 w-3" />
      <Sparkle variant="t3" className="absolute right-[26%] top-20 h-2.5 w-2.5" />
      <Loop className="doodle-drift absolute -right-1 bottom-4 hidden h-6 w-10 text-ink/25 sm:block" />
      <Orbit className="absolute right-[40%] -top-5 hidden h-14 w-14 text-ink/10 lg:block" />
    </div>
  );
}

/** Celebratory burst for the "Lesson complete" card. */
export function CompleteDoodles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-24 max-w-xs text-ink/40">
      <Sparkle className="absolute left-[18%] top-2 h-4 w-4" />
      <Sparkle variant="t2" className="absolute right-[20%] top-1 h-5 w-5" />
      <Sparkle variant="t3" className="absolute left-[38%] top-9 h-2.5 w-2.5" />
      <Sparkle variant="t2" className="absolute right-[34%] top-10 h-3 w-3" />
    </div>
  );
}
