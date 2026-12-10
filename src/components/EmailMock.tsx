/**
 * Renders a fake email client view of a MockEmail.
 *
 * Two hooks make the same layout work for every activity:
 *   renderSeg  → wraps each run of text (Spot the Phish, "select the red flags")
 *   wrapPart   → wraps a whole part such as the sender address or attachment
 *                (quiz questions like "tap the sender's real address")
 */
import { Paperclip } from "lucide-react";
import type { EmailPart, MockEmail, Seg } from "@/lib/content";

export type SegRenderer = (seg: Seg, key: string) => React.ReactNode;
export type PartWrapper = (part: EmailPart, node: React.ReactNode) => React.ReactNode;
const plain: SegRenderer = (s) => s.text;
const asIs: PartWrapper = (_p, node) => node;

export function EmailMock({ email, renderSeg = plain, wrapPart = asIs, renderCta, label }: {
  email: MockEmail;
  renderSeg?: SegRenderer;
  wrapPart?: PartWrapper;
  /** Optional custom renderer for the link button (e.g. to reveal the real URL) */
  renderCta?: (cta: NonNullable<MockEmail["cta"]>) => React.ReactNode;
  label: string;
}) {
  return (
    <article aria-label={label} className="overflow-hidden rounded-2xl border border-line bg-surface text-left">
      {/* fake window chrome */}
      <div aria-hidden className="flex items-center gap-1.5 border-b border-line bg-canvas px-4 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-[#D9D9DC]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#D9D9DC]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#D9D9DC]" />
        <span className="ml-2 text-[12px] text-ink-muted">Inbox · practice email</span>
      </div>
      <div className="space-y-1.5 border-b border-line px-5 py-4">
        <h3 className="text-[16px] font-semibold leading-snug">
          {wrapPart("subject", email.subject.map((s, i) => <span key={i}>{renderSeg(s, `subject-${i}`)}</span>))}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand-dark">
            {email.fromName.text.charAt(0)}
          </span>
          <span className="font-semibold">{wrapPart("fromName", renderSeg(email.fromName, "fromName"))}</span>
          <span className="text-ink-muted">
            &lt;{wrapPart("fromAddress", renderSeg(email.fromAddress, "fromAddress"))}&gt;
          </span>
        </div>
        <p className="text-[12.5px] text-ink-muted">
          to {email.to} · {email.date}
        </p>
      </div>
      <div className="space-y-3 px-5 py-5 text-[14.5px] leading-relaxed">
        <p>{wrapPart("greeting", renderSeg(email.greeting, "greeting"))}</p>
        {email.body.map((para, pi) => (
          <p key={pi}>
            {wrapPart("body", para.map((s, si) => <span key={si}>{renderSeg(s, `body-${pi}-${si}`)}</span>))}
          </p>
        ))}
        {email.attachment && (
          <div>
            {wrapPart(
              "attachment",
              <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-1.5 text-[13px]">
                <Paperclip size={14} aria-hidden className="text-ink-muted" />
                {renderSeg(email.attachment, "attachment")}
              </span>,
            )}
          </div>
        )}
        {email.cta && (
          <div>
            {renderCta ? (
              renderCta(email.cta)
            ) : (
              wrapPart("cta", <span className="inline-block rounded-lg bg-[#1a73e8] px-4 py-2 text-[13.5px] font-medium text-white">{email.cta.label}</span>)
            )}
          </div>
        )}
        <p className="whitespace-pre-line text-[13px] text-ink-muted">
          {wrapPart("signature", email.signature.map((s, i) => <span key={i}>{renderSeg(s, `sig-${i}`)}</span>))}
        </p>
      </div>
    </article>
  );
}
