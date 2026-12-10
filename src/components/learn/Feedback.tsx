/**
 * Feedback — the one way every activity and quiz question responds.
 *   right → green, short praise (the "light reward")
 *   wrong → amber, a brief explanation, never blame
 *   info  → neutral hint
 * Announced to screen readers via aria-live.
 */
import { Check, Info, RotateCcw } from "lucide-react";

export function Feedback({ tone, title, children }: { tone: "right" | "wrong" | "info"; title: string; children?: React.ReactNode }) {
  const styles = {
    right: "border-correct/25 bg-correct-soft text-correct",
    wrong: "border-wrong/25 bg-wrong-soft text-wrong",
    info: "border-line bg-canvas text-ink",
  }[tone];
  const Icon = tone === "right" ? Check : tone === "wrong" ? RotateCcw : Info;
  return (
    <div role="status" aria-live="polite" className={`animate-pop flex gap-3 rounded-xl border px-4 py-3 ${styles}`}>
      <Icon size={18} aria-hidden className="mt-0.5 shrink-0" strokeWidth={2.5} />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-[14px] text-ink">{children}</div>}
      </div>
    </div>
  );
}

/** Small heading + instruction shown at the top of every activity. */
export function ActivityHeader({ kind, prompt }: { kind: string; prompt: string }) {
  return (
    <div>
      <p className="text-[12px] font-medium text-ink-muted">{kind}</p>
      <h2 data-step-heading tabIndex={-1} className="mt-2 text-[18px] font-semibold leading-snug tracking-tight outline-none">
        {prompt}
      </h2>
    </div>
  );
}

/** Props every lesson block component receives. */
export type BlockProps<B> = {
  block: B;
  /** Call once the learner has completed the activity (unlocks Continue) */
  onDone: () => void;
  /** True when re-visiting a finished lesson (nothing is enforced) */
  review?: boolean;
};
