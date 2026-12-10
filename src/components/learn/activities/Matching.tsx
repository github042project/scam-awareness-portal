"use client";
/**
 * Matching — pair each item on the left with its meaning on the right.
 * Tap (or press Enter on) a left item, then its match. Right answers lock in
 * green; a wrong pick shakes and explains, so the learner can try again.
 */
import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { shuffle, type Block } from "@/lib/content";
import { ActivityHeader, Feedback, type BlockProps } from "../Feedback";

export function Matching({ block, onDone }: BlockProps<Extract<Block, { type: "matching" }>>) {
  const pairs = block.pairs;
  // Right-hand meanings in random order (indexes into pairs)
  const rights = useMemo(() => {
    const order = shuffle(pairs.map((_, i) => i));
    return order.every((n, i) => n === i) && order.length > 1 ? [...order.slice(1), order[0]] : order;
  }, [pairs]);
  const [active, setActive] = useState<number | null>(0);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [miss, setMiss] = useState<{ left: number; right: number } | null>(null);

  const allDone = matched.size === pairs.length;

  const pickRight = (r: number) => {
    if (active === null || matched.has(r)) return;
    if (r === active) {
      const next = new Set(matched).add(r);
      setMatched(next);
      setMiss(null);
      const remaining = pairs.findIndex((_, i) => !next.has(i));
      setActive(remaining === -1 ? null : remaining);
      if (next.size === pairs.length) onDone();
    } else {
      setMiss({ left: active, right: r });
    }
  };

  return (
    <div>
      <ActivityHeader kind="Match" prompt={block.prompt} />
      <p className="mt-2 text-[14px] text-ink-muted">Pick an item on the left, then its match on the right.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
        <ul className="space-y-2.5" aria-label="Items">
          {pairs.map((p, i) => {
            const done = matched.has(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={done}
                  aria-pressed={active === i}
                  onClick={() => { setActive(i); setMiss(null); }}
                  className={`option flex min-h-[64px] items-center gap-2 text-[14px] ${
                    done ? "!border-correct/30 !bg-correct-soft text-ink" : active === i ? "!border-brand !bg-brand/[.04] ring-2 ring-brand/15" : ""
                  }`}
                >
                  {done && <Check size={16} aria-hidden className="shrink-0 text-correct" strokeWidth={2.5} />}
                  <span>{p.left}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <ul className="space-y-2.5" aria-label="Meanings">
          {rights.map((r) => {
            const done = matched.has(r);
            const wrong = miss?.right === r;
            return (
              <li key={r}>
                <button
                  type="button"
                  disabled={done || active === null}
                  onClick={() => pickRight(r)}
                  className={`option flex min-h-[64px] items-center gap-2 text-[14px] ${
                    done ? "!border-correct/30 !bg-correct-soft" : wrong ? "animate-shake !border-wrong/50 !bg-wrong-soft" : ""
                  }`}
                >
                  {done && <Check size={16} aria-hidden className="shrink-0 text-correct" strokeWidth={2.5} />}
                  <span>{pairs[r].right}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-5 min-h-[56px]">
        {allDone ? (
          <Feedback tone="right" title="All matched. Nicely done." />
        ) : miss ? (
          <Feedback tone="wrong" title="Not quite, try another">
            &ldquo;{pairs[miss.right].right}&rdquo; goes with a different item.
          </Feedback>
        ) : null}
      </div>
    </div>
  );
}
