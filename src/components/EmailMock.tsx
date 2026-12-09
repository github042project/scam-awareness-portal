/**
 * Renders a fake email client view of a MockEmail. Every text segment goes
 * through `renderSeg`, so the same layout powers both the annotated
 * "Email anatomy" page and the "Spot the Red Flags" game.
 */
import { Paperclip } from "lucide-react";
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
    <article aria-label={label} className="card overflow-hidden">
      {/* fake window chrome */}
      <div aria-hidden className="flex items-center gap-1.5 border-b border-line bg-canvas px-3 py-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-2 text-[11px] text-ink-muted">Inbox · simulated message</span>
      </div>
      <div className="space-y-1 border-b border-line px-4 py-3">
        <h3 className="text-[15px] font-semibold leading-snug">
          {email.subject.map((s, i) => <span key={i}>{renderSeg(s, `subject-${i}`)}</span>)}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 text-[12.5px]">
          <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand-dark">
            {email.fromName.text.charAt(0)}
          </span>
          <span className="font-semibold">{renderSeg(email.fromName, "fromName")}</span>
          <span className="text-ink-muted">&lt;{renderSeg(email.fromAddress, "fromAddress")}&gt;</span>
        </div>
        <p className="text-[11.5px] text-ink-muted">
          to {email.to} · {email.date}
        </p>
      </div>
      <div className="space-y-3 px-4 py-4 text-[13.5px] leading-relaxed">
        <p>{renderSeg(email.greeting, "greeting")}</p>
        {email.body.map((para, pi) => (
          <p key={pi}>
            {para.map((s, si) => <span key={si}>{renderSeg(s, `body-${pi}-${si}`)}</span>)}
          </p>
        ))}
        {email.attachment && (
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[12.5px]">
            <Paperclip size={13} className="text-ink-muted" aria-hidden />
            {renderSeg(email.attachment, "attachment")}
          </div>
        )}
        {email.cta && (
          <div>
            {renderCta ? (
              renderCta(email.cta)
            ) : (
              <span className="inline-block rounded-md bg-[#1a73e8] px-4 py-2 text-[13px] font-medium text-white">{email.cta.label}</span>
            )}
          </div>
        )}
        <p className="whitespace-pre-line text-[12.5px] text-ink-muted">
          {email.signature.map((s, i) => <span key={i}>{renderSeg(s, `sig-${i}`)}</span>)}
        </p>
      </div>
    </article>
  );
}
