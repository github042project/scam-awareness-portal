"use client";
/**
 * FlipCards — tap a card to turn it over and read a key term.
 * Flipping every card completes the activity.
 */
import { useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import type { Block } from "@/lib/content";
import { ActivityHeader, Feedback, type BlockProps } from "../Feedback";

export function FlipCards({ block, onDone }: BlockProps<Extract<Block, { type: "flip" }>>) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [seen, setSeen] = useState<Set<number>>(new Set());

  const flip = (i: number) => {
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
    if (!seen.has(i)) {
      const n = new Set(seen).add(i);
      setSeen(n);
      if (n.size === block.cards.length) onDone();
    }
  };

  return (
    <div>
      <ActivityHeader kind="Key terms" prompt={block.prompt} />
      <p className="mt-2 text-[14px] text-ink-muted">{seen.size} of {block.cards.length} turned over</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {block.cards.map((c, i) => {
          const isOpen = open.has(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => flip(i)}
              aria-pressed={isOpen}
              className="group h-36 text-left [perspective:900px]"
            >
              <span className={`relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${isOpen ? "[transform:rotateY(180deg)]" : ""}`}>
                {/* front */}
                <span className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 [backface-visibility:hidden] group-hover:border-brand/40" aria-hidden={isOpen}>
                  <span className="text-[18px] font-semibold">{c.front}</span>
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted">
                    {seen.has(i) ? <Check size={14} aria-hidden className="text-correct" /> : <RefreshCw size={13} aria-hidden />} Tap to {seen.has(i) ? "see again" : "reveal"}
                  </span>
                </span>
                {/* back */}
                <span className="absolute inset-0 flex flex-col justify-center rounded-2xl border border-brand/25 bg-brand-soft p-5 [backface-visibility:hidden] [transform:rotateY(180deg)]" aria-hidden={!isOpen}>
                  <span className="text-[12px] font-medium uppercase tracking-wider text-brand-dark">{c.front}</span>
                  <span className="mt-1.5 text-[14.5px] leading-snug">{c.back}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {seen.size === block.cards.length && (
        <div className="mt-5">
          <Feedback tone="right" title="All terms covered." />
        </div>
      )}
    </div>
  );
}
