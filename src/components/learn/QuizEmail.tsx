"use client";
/**
 * QuizEmail — the quiz's mock email in one of three modes:
 *   view  → read-only; hovering / focusing the link button shows its real address
 *   part  → every part (sender, subject, attachment…) is one tappable target
 *   flags → every run of text can be selected, up to `max` pieces
 * After answering, `reveal` colours the learner's picks green (right) or
 * amber (wrong) and outlines the right answer.
 */
import { useState } from "react";
import type { EmailPart, MockEmail, Seg } from "@/lib/content";
import { EmailMock, type PartWrapper, type SegRenderer } from "@/components/EmailMock";
import { InlineTap } from "./InlineTap";

type Props =
  | { mode: "view"; email: MockEmail }
  | { mode: "part"; email: MockEmail; picked: EmailPart | null; answer: EmailPart; reveal: boolean; onPick: (p: EmailPart) => void }
  | { mode: "flags"; email: MockEmail; picked: string[]; max: number; reveal: boolean; onToggle: (key: string) => void };


export function QuizEmail(props: Props) {
  const { email } = props;
  const [hover, setHover] = useState(false);

  const linkButton = (cta: NonNullable<MockEmail["cta"]>) => (
    <span className="relative inline-block">
      <span
        tabIndex={props.mode === "view" ? 0 : -1}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        onTouchStart={() => setHover(true)}
        className="inline-block cursor-default rounded-lg bg-[#1a73e8] px-4 py-2 text-[13.5px] font-medium text-white"
        aria-describedby="quiz-link-tip"
      >
        {cta.label}
      </span>
      <span id="quiz-link-tip" role="tooltip" className={`absolute left-0 top-full z-10 mt-1.5 whitespace-nowrap rounded bg-ink px-2 py-1 font-mono text-[11.5px] text-white shadow ${hover ? "" : "sr-only"}`}>
        {cta.realUrl}
      </span>
    </span>
  );

  if (props.mode === "view") {
    return <EmailMock email={email} label="Quiz email" renderCta={linkButton} />;
  }

  if (props.mode === "part") {
    const { picked, answer, reveal, onPick } = props;
    const wrapPart: PartWrapper = (part, node) => {
      const isPicked = picked === part;
      const style = reveal
        ? part === answer
          ? "outline outline-2 outline-correct bg-correct-soft"
          : isPicked
            ? "outline outline-2 outline-wrong bg-wrong-soft"
            : ""
        : isPicked
          ? "outline outline-2 outline-brand bg-brand/[.04]"
          : "hover:bg-brand/[.04] hover:outline hover:outline-1 hover:outline-brand/40";
      return (
        <InlineTap disabled={reveal} onTap={() => onPick(part)} pressed={isPicked} className={`rounded-md ${style}`}>
          {node}
        </InlineTap>
      );
    };
    return (
      <EmailMock
        email={email}
        label="Quiz email. Tap a part to answer."
        wrapPart={wrapPart}
        renderCta={(cta) => wrapPart("cta", <span className="inline-block rounded-lg bg-[#1a73e8] px-4 py-2 text-[13.5px] font-medium text-white">{cta.label}</span>)}
      />
    );
  }

  const { picked, max, reveal, onToggle } = props;
  const piece = (seg: Seg, key: string, children: React.ReactNode) => {
    const isPicked = picked.includes(key);
    const isFlag = Boolean(seg.flag && email.flags[seg.flag]);
    const style = reveal
      ? isPicked
        ? isFlag ? "bg-correct-soft outline outline-2 outline-correct" : "bg-wrong-soft outline outline-2 outline-wrong"
        : isFlag ? "underline decoration-correct decoration-dashed decoration-2 underline-offset-4" : ""
      : isPicked
        ? "bg-brand-soft outline outline-2 outline-brand"
        : "hover:bg-canvas hover:outline hover:outline-1 hover:outline-line";
    return (
      <InlineTap
        disabled={reveal || (!isPicked && picked.length >= max)}
        onTap={() => onToggle(key)}
        pressed={isPicked}
        className={style}
      >
        {children}
        {reveal && isFlag && <span className="sr-only"> (red flag: {email.flags[seg.flag!].title})</span>}
      </InlineTap>
    );
  };
  const renderSeg: SegRenderer = (seg, key) => piece(seg, key, seg.text);
  return (
    <EmailMock
      email={email}
      label={`Quiz email. Select up to ${max} red flags.`}
      renderSeg={renderSeg}
      renderCta={(cta) => piece({ text: cta.label, flag: cta.flag }, "cta", <span className="inline-block rounded-lg bg-[#1a73e8] px-4 py-2 text-[13.5px] font-medium text-white">{cta.label}</span>)}
    />
  );
}

/** Find the segment for a key produced by EmailMock (used to score "flags" answers). */
export function segForKey(email: MockEmail, key: string): Seg | null {
  if (key === "cta") return email.cta ? { text: email.cta.label, flag: email.cta.flag } : null;
  if (key === "fromName") return email.fromName;
  if (key === "fromAddress") return email.fromAddress;
  if (key === "greeting") return email.greeting;
  if (key === "attachment") return email.attachment ?? null;
  const [kind, a, b] = key.split("-");
  if (kind === "subject") return email.subject[Number(a)] ?? null;
  if (kind === "sig") return email.signature[Number(a)] ?? null;
  if (kind === "body") return email.body[Number(a)]?.[Number(b)] ?? null;
  return null;
}
