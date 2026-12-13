/**
 * Monochrome spot illustrations (black / white / grey), flat-geometric style.
 * Used on lesson headers, the quiz intro and the certificate so the course
 * feels polished without colour. Pure SVG — no images, themeable, crisp at any
 * size. A subtle floating element adds life (see `.lms-float` in globals.css).
 */
import type { Lesson } from "@/lib/content";

const INK = "#111827";
const SLATE = "#374151";
const MUTED = "#9CA3AF";
const LINE = "#E5E7EB";
const SOFT = "#F3F4F6";
const WHITE = "#FFFFFF";

type ArtProps = { className?: string };
const box = "0 0 240 150";

/** Decorative dots + blobs shared across scenes (left-side texture). */
function Texture() {
  return (
    <g>
      <circle cx="46" cy="74" r="42" fill={SOFT} />
      <circle cx="30" cy="34" r="6" fill={LINE} />
      <circle cx="96" cy="26" r="4" fill={MUTED} />
      <circle cx="22" cy="118" r="4" fill={MUTED} />
      <circle cx="104" cy="122" r="6" fill={LINE} />
    </g>
  );
}

/** Phishing email: envelope with a fishing hook. */
export function ArtPhish({ className }: ArtProps) {
  return (
    <svg viewBox={box} className={className} fill="none" aria-hidden role="presentation">
      <Texture />
      <g className="lms-float">
        <path d="M150 20 C150 44 132 44 132 62 C132 76 150 76 150 62" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx="150" cy="18" r="4" fill={WHITE} stroke={INK} strokeWidth="3" />
        <path d="M132 62 l-7 5 7 6 7 -6 z" fill={INK} />
      </g>
      <rect x="112" y="60" width="104" height="66" rx="8" fill={WHITE} stroke={INK} strokeWidth="3" />
      <path d="M115 66 L164 102 L213 66" fill={SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="150" y="104" width="30" height="8" rx="4" fill={LINE} />
    </svg>
  );
}

/** Fake link / URL: a browser window with an address bar. */
export function ArtLink({ className }: ArtProps) {
  return (
    <svg viewBox={box} className={className} fill="none" aria-hidden role="presentation">
      <Texture />
      <rect x="104" y="36" width="116" height="82" rx="10" fill={WHITE} stroke={INK} strokeWidth="3" />
      <path d="M104 52 h116" stroke={INK} strokeWidth="3" />
      <circle cx="116" cy="44" r="2.6" fill={MUTED} />
      <circle cx="126" cy="44" r="2.6" fill={LINE} />
      <circle cx="136" cy="44" r="2.6" fill={LINE} />
      <rect x="114" y="62" width="96" height="12" rx="6" fill={SOFT} stroke={LINE} strokeWidth="1.5" />
      <path d="M120 68 h40" stroke={SLATE} strokeWidth="3" strokeLinecap="round" />
      <rect x="114" y="84" width="54" height="7" rx="3.5" fill={LINE} />
      <rect x="114" y="96" width="78" height="7" rx="3.5" fill={LINE} />
      <g className="lms-float">
        <circle cx="178" cy="98" r="15" fill={WHITE} stroke={INK} strokeWidth="3" />
        <path d="M189 109 l10 10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** MFA / passwords: a shield with a tick and a code chip. */
export function ArtMfa({ className }: ArtProps) {
  return (
    <svg viewBox={box} className={className} fill="none" aria-hidden role="presentation">
      <Texture />
      <path d="M164 28 l40 14 v34 c0 28 -22 42 -40 50 c-18 -8 -40 -22 -40 -50 v-34 z" fill={WHITE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M148 76 l12 12 22 -26" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <g className="lms-float">
        <rect x="150" y="104" width="52" height="22" rx="6" fill={SOFT} stroke={INK} strokeWidth="2.5" />
        <circle cx="162" cy="115" r="3" fill={INK} />
        <circle cx="174" cy="115" r="3" fill={SLATE} />
        <circle cx="186" cy="115" r="3" fill={MUTED} />
      </g>
    </svg>
  );
}

/** Reporting: a flag and a checked shield. */
export function ArtReport({ className }: ArtProps) {
  return (
    <svg viewBox={box} className={className} fill="none" aria-hidden role="presentation">
      <Texture />
      <path d="M134 28 v98" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M134 32 h58 l-12 16 12 16 h-58 z" fill={WHITE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M160 40 l6 6 12 -12" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g className="lms-float">
        <circle cx="190" cy="104" r="20" fill={WHITE} stroke={INK} strokeWidth="3" />
        <path d="M181 104 l6 6 12 -14" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Hero: magnifier over a shield (security awareness). */
export function ArtHero({ className }: ArtProps) {
  return (
    <svg viewBox={box} className={className} fill="none" aria-hidden role="presentation">
      <Texture />
      <path d="M150 26 l42 15 v34 c0 29 -23 44 -42 52 c-19 -8 -42 -23 -42 -52 v-34 z" fill={WHITE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M150 40 l28 10 v24 c0 20 -16 30 -28 36 c-12 -6 -28 -16 -28 -36 v-24 z" fill={SOFT} />
      <g className="lms-float">
        <circle cx="150" cy="74" r="20" fill="none" stroke={INK} strokeWidth="3.5" />
        <path d="M164 88 l14 14" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M150 66 l5 5 9 -10" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Award: a medal / ribbon for the certificate. */
export function ArtAward({ className }: ArtProps) {
  return (
    <svg viewBox={box} className={className} fill="none" aria-hidden role="presentation">
      <Texture />
      <path d="M134 96 l-10 34 18 -8 10 16 12 -40 z" fill={WHITE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M186 96 l10 34 -18 -8 -10 16 -12 -40 z" fill={SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <g className="lms-float">
        <circle cx="160" cy="66" r="38" fill={WHITE} stroke={INK} strokeWidth="3" />
        <circle cx="160" cy="66" r="27" fill={SOFT} stroke={LINE} strokeWidth="2" />
        <path d="M160 48 l5.6 11.4 12.6 1.8 -9.1 8.9 2.1 12.5 -11.2 -5.9 -11.2 5.9 2.1 -12.5 -9.1 -8.9 12.6 -1.8 z" fill={INK} />
      </g>
    </svg>
  );
}

const ART = { phish: ArtPhish, link: ArtLink, mfa: ArtMfa, report: ArtReport } as const;
type ArtKey = keyof typeof ART;
const LABEL: Record<ArtKey, string> = {
  phish: "Spotting phishing",
  link: "Links & web addresses",
  mfa: "Passwords & sign-in",
  report: "Reporting threats",
};

/** Choose a lesson's illustration theme by keyword, with a stable fallback. */
export function lessonArtKey(lesson: Lesson, index: number): ArtKey {
  const hay = `${lesson.slug} ${lesson.title}`.toLowerCase();
  return /report|forward/.test(hay) ? "report" :
    /mfa|passw|otp|login|account|authenticat/.test(hay) ? "mfa" :
    /link|url|domain|website|address/.test(hay) ? "link" :
    /mail|phish|sender|spot|scam/.test(hay) ? "phish" :
    (["phish", "link", "mfa", "report"] as ArtKey[])[index % 4];
}

/** Full-width decorative banner for a lesson header (art + theme label, not the title). */
export function LessonBanner({ lesson, index }: { lesson: Lesson; index: number }) {
  const key = lessonArtKey(lesson, index);
  const Art = ART[key];
  return (
    <div className="lms-banner group relative mb-5 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-canvas to-surface">
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[46%]">
        <Art className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.05]" />
      </div>
      <div className="relative px-5 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Lesson {index + 1}</p>
        <p className="mt-0.5 text-[15px] font-semibold leading-snug text-ink">{LABEL[key]}</p>
      </div>
    </div>
  );
}
