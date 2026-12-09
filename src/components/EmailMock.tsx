/**
 * Renders a fake email client view of a MockEmail. Every text segment goes
 * through `renderSeg`, so the same layout powers both the annotated
 * "Email anatomy" page and the "Spot the Red Flags" game.
 */
import type { MockEmail, Seg } from "@/lib/content";

export type SegRenderer = (seg: Seg, key: string) => React.ReactNode;
const plain: SegRenderer = (s) => s.text;

export function EmailMock({ email, renderSeg = plain, renderCta, label }: {
  email: MockEmail;
  renderSeg?: SegRenderer;
  /** Optional custom renderer for the CTA button (e.g. to show the real URL) */
  renderCta?: (cta: NonNullable<MockEmail["cta"]>) => React.ReactNode;
  label: string;
}) {
  return (
    <article aria-label={label} className="card overflow-hidden shadow-lg">
      {/* fake window chrome */}
      <div aria-hidden className="flex items-center gap-1.5 border-b border-line bg-canvas px-4 py-2">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-3 text-xs text-ink-muted">Inbox · simulated message</span>
      </div>
      <div className="space-y-1 border-b border-line px-5 py-4">
        <h3 className="text-lg font-semibold leading-snug">
          {email.subject.map((s, i) => <span key={i}>{renderSeg(s, `subject-${i}`)}</span>)}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 text-sm">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft font-bold text-brand-dark">
            {email.fromName.text.charAt(0)}
          </span>
          <span className="font-semibold">{renderSeg(email.fromName, "fromName")}</span>
          <span className="text-ink-muted">&lt;{renderSeg(email.fromAddress, "fromAddress")}&gt;</span>
        </div>
        <p className="text-xs text-ink-muted">
          to {email.to} · {email.date}
        </p>
      </div>
      <div className="space-y-4 px-5 py-5 text-[15px] leading-relaxed">
        <p>{renderSeg(email.greeting, "greeting")}</p>
        {email.body.map((para, pi) => (
          <p key={pi}>
            {para.map((s, si) => <span key={si}>{renderSeg(s, `body-${pi}-${si}`)}</span>)}
          </p>
        ))}
        {email.attachment && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm">
            <span aria-hidden>📎</span>
            {renderSeg(email.attachment, "attachment")}
          </div>
        )}
        {email.cta && (
          <div>
            {renderCta ? (
              renderCta(email.cta)
            ) : (
              <span className="inline-block rounded-md bg-[#1a73e8] px-5 py-2.5 font-semibold text-white">{email.cta.label}</span>
            )}
          </div>
        )}
        <p className="whitespace-pre-line text-sm text-ink-muted">
          {email.signature.map((s, i) => <span key={i}>{renderSeg(s, `sig-${i}`)}</span>)}
        </p>
      </div>
    </article>
  );
}
