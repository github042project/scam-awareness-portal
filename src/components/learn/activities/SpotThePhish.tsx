"use client";
/**
 * SpotThePhish — tap the suspicious parts of a realistic email.
 * Every piece of text is tappable. Red flags light up and explain
 * themselves; normal text says so. Finding three unlocks Continue, and
 * "Show the rest" reveals anything still hidden.
 */
import { useState } from "react";
import { Check } from "lucide-react";
import type { Block, Seg } from "@/lib/content";
import { EmailMock, type SegRenderer } from "@/components/EmailMock";
import { InlineTap } from "../InlineTap";
import { ActivityHeader, Feedback, type BlockProps } from "../Feedback";

const NEEDED = 3;

export function SpotThePhish({ block, onDone }: BlockProps<Extract<Block, { type: "spot" }>>) {
  const { email } = block;
  const flagIds = Object.keys(email.flags);
  const [found, setFound] = useState<string[]>([]);
  const [last, setLast] = useState<{ flag: string | null } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showUrl, setShowUrl] = useState(false);

  const need = Math.min(NEEDED, flagIds.length);
  const tap = (flag: string | undefined) => {
    if (flag && email.flags[flag]) {
      setLast({ flag });
      if (!found.includes(flag)) {
        const next = [...found, flag];
        setFound(next);
        if (next.length === need) onDone();
      }
    } else {
      setLast({ flag: null });
    }
  };

  const isOn = (flag?: string) => Boolean(flag && found.includes(flag));
  // "Show me where" outlines the flags not found yet; the learner still taps them to finish
  const isHint = (flag?: string) => Boolean(flag && revealed && !found.includes(flag));

  const piece = (seg: Seg, children: React.ReactNode, key?: string) => {
    const on = isOn(seg.flag);
    const hint = isHint(seg.flag);
    const n = seg.flag ? flagIds.indexOf(seg.flag) + 1 : 0;
    return (
      <InlineTap
        key={key}
        onTap={() => tap(seg.flag)}
        className={`relative ${
          on
            ? "bg-brand-soft text-brand-dark underline decoration-brand decoration-2 underline-offset-4"
            : hint
              ? "animate-pulse rounded outline outline-2 outline-dashed outline-brand/60"
              : "hover:bg-canvas hover:outline hover:outline-1 hover:outline-line"
        }`}
      >
        {on && (
          <span aria-hidden className="absolute -left-2 -top-2.5 grid h-4 w-4 place-items-center rounded-full bg-brand text-[10px] font-semibold text-white no-underline">
            {n}
          </span>
        )}
        {children}
        {on && <span className="sr-only"> (red flag: {email.flags[seg.flag!].title})</span>}
      </InlineTap>
    );
  };

  const renderSeg: SegRenderer = (seg, key) => piece(seg, seg.text, key);
  const total = flagIds.length;
  const all = found.length >= need;
  const lastFlag = last?.flag ? email.flags[last.flag] : null;

  return (
    <div>
      <ActivityHeader kind="Spot the phish" prompt={block.prompt} />

      <div className="mt-5 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[.07]" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${((revealed ? total : found.length) / total) * 100}%` }} />
        </div>
        <span className="text-[13px] font-medium tabular-nums">{revealed ? total : found.length} of {total} found</span>
      </div>

      <div className="mt-4 min-h-[76px]">
        {lastFlag ? (
          <Feedback tone="right" title={lastFlag.title}>{lastFlag.explain}</Feedback>
        ) : last ? (
          <Feedback tone="info" title="That part looks normal">Keep looking. Check the sender, the wording and the link.</Feedback>
        ) : (
          <Feedback tone="info" title={`Find at least ${need} red flags`}>Tap any part of the email below.</Feedback>
        )}
      </div>

      <div className="mt-4">
        <EmailMock
          email={email}
          renderSeg={renderSeg}
          label="Practice email. Every part can be tapped."
          renderCta={(cta) => (
            <span className="relative inline-block">
              {piece(
                { text: cta.label, flag: cta.flag },
                <span
                  onMouseEnter={() => setShowUrl(true)}
                  onMouseLeave={() => setShowUrl(false)}
                  onFocus={() => setShowUrl(true)}
                  onBlur={() => setShowUrl(false)}
                  className="inline-block rounded-lg bg-[#1a73e8] px-4 py-2 text-[13.5px] font-medium text-white no-underline"
                >
                  {cta.label}
                </span>,
              )}
              <span className="mt-1 block text-[12px] text-ink-muted">Shows: {cta.shownUrl}</span>
              {(showUrl || isOn(cta.flag)) && (
                <span className="mt-1 inline-block rounded bg-ink px-2 py-1 font-mono text-[11.5px] text-white">Really goes to: {cta.realUrl}</span>
              )}
            </span>
          )}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {all ? (
          <p className="inline-flex items-center gap-2 font-medium text-correct">
            <Check size={18} aria-hidden strokeWidth={2.5} /> {found.length === total ? "You found every red flag. Great eye!" : `You found ${found.length} red flags. Nice work.`}
          </p>
        ) : revealed ? (
          <p className="text-[13.5px] text-ink-muted">
            The outlined parts are red flags. Tap {need - found.length} more to finish.
          </p>
        ) : (
          <button type="button" className="btn-quiet" onClick={() => setRevealed(true)}>
            Show me where
          </button>
        )}
      </div>
    </div>
  );
}
