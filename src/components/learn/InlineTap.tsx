/**
 * InlineTap — a tappable run of text that wraps like normal text.
 * (A real <button> is always laid out as a block-ish box, which breaks
 * sentences apart.) Behaves like a button for keyboard and screen readers.
 */
export function InlineTap({ onTap, pressed, disabled = false, className = "", children }: {
  onTap: () => void;
  pressed?: boolean;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={pressed}
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && onTap()}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTap();
        }
      }}
      className={`cursor-pointer rounded px-0.5 transition-colors [box-decoration-break:clone] [-webkit-box-decoration-break:clone] ${disabled ? "cursor-default" : ""} ${className}`}
    >
      {children}
    </span>
  );
}
