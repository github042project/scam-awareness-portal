/**
 * "Kavach" — the course mascot: an original shield-detective character
 * (kavach = "armour/shield" in Hindi). Pure SVG, no external art.
 * Colors follow the brand tokens via CSS variables.
 */
type Mood = "happy" | "thinking" | "cheer" | "oops";

export function Mascot({ mood = "happy", size = 140, className = "", title }: {
  mood?: Mood;
  size?: number;
  className?: string;
  /** Accessible label; decorative (aria-hidden) when omitted */
  title?: string;
}) {
  const mouth = {
    happy: <path d="M50 70 Q60 79 70 70" stroke="#2A2A2A" strokeWidth="3" fill="none" strokeLinecap="round" />,
    cheer: <path d="M48 68 Q60 84 72 68 Z" fill="#2A2A2A" />,
    thinking: <path d="M52 73 L68 71" stroke="#2A2A2A" strokeWidth="3" strokeLinecap="round" />,
    oops: <ellipse cx="60" cy="73" rx="5" ry="6" fill="#2A2A2A" />,
  }[mood];

  return (
    <svg
      viewBox="0 0 120 130"
      width={size}
      height={size * (130 / 120)}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* shadow */}
      <ellipse cx="60" cy="124" rx="30" ry="4" fill="#000" opacity=".08" />
      {/* shield body */}
      <path d="M60 18 L98 30 V62 C98 90 80 108 60 116 C40 108 22 90 22 62 V30 Z" fill="var(--brand-primary)" />
      <path d="M60 26 L90 36 V62 C90 85 76 100 60 107 C44 100 30 85 30 62 V36 Z" fill="#fff" />
      {/* cheeks */}
      <circle cx="42" cy="68" r="5" fill="var(--brand-primary-soft)" />
      <circle cx="78" cy="68" r="5" fill="var(--brand-primary-soft)" />
      {/* eyes */}
      {mood === "cheer" ? (
        <>
          <path d="M43 56 Q48 50 53 56" stroke="#2A2A2A" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M67 56 Q72 50 77 56" stroke="#2A2A2A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="48" cy="56" r="5" fill="#2A2A2A" />
          <circle cx="72" cy="56" r="5" fill="#2A2A2A" />
          <circle cx="49.5" cy="54.5" r="1.6" fill="#fff" />
          <circle cx="73.5" cy="54.5" r="1.6" fill="#fff" />
        </>
      )}
      {mood === "thinking" && <path d="M66 46 L78 44" stroke="#2A2A2A" strokeWidth="2.5" strokeLinecap="round" />}
      {mouth}
      {/* detective hat */}
      <path d="M30 26 C32 10 88 10 90 26 Z" fill="#2A2A2A" />
      <rect x="22" y="24" width="76" height="7" rx="3.5" fill="#2A2A2A" />
      <rect x="34" y="20" width="52" height="4" fill="var(--brand-primary)" />
      {/* magnifying glass */}
      <g transform="translate(92 74) rotate(30)">
        <rect x="-3" y="10" width="6" height="22" rx="3" fill="#6B4E2E" />
        <circle cx="0" cy="0" r="11" fill="#E8F3FF" stroke="#2A2A2A" strokeWidth="3.5" />
        <path d="M-5 -4 A6 6 0 0 1 2 -6" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
