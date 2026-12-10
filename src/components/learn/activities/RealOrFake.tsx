"use client";
/**
 * RealOrFake — classify messages one at a time.
 * Tap "Real" / "Fake", swipe the card (right = real, left = fake) or use the
 * ← / → keys. Each answer explains why, then the next message slides in.
 */
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Block } from "@/lib/content";
import { ActivityHeader, Feedback, type BlockProps } from "../Feedback";

export function RealOrFake({ block, onDone }: BlockProps<Extract<Block, { type: "realOrFake" }>>) {
  const items = block.items;
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null); // true = said "fake"
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number } | null>(null);
  const card = items[i];

  const decide = (saysFake: boolean) => {
    if (answer !== null || finished) return;
    setAnswer(saysFake);
    if (saysFake === card.phish) setScore((s) => s + 1);
    setDx(0);
  };
  const next = () => {
    if (i + 1 < items.length) {
      setI(i + 1);
      setAnswer(null);
    } else {
      setFinished(true);
      onDone();
    }
  };

  // keyboard: ← fake, → real, Enter for next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, [contenteditable]")) return;
      if (answer === null && e.key === "ArrowLeft") decide(true);
      else if (answer === null && e.key === "ArrowRight") decide(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) {
    return (
      <div>
        <ActivityHeader kind="Real or fake" prompt={block.prompt} />
        <div className="mt-6">
          <Feedback tone="right" title={`You got ${score} of ${items.length} right`}>
            {score === items.length ? "A perfect round. You're getting good at this." : "Each one you got wrong is a pattern you'll now recognise."}
          </Feedback>
        </div>
      </div>
    );
  }

  const correct = answer !== null && answer === card.phish;

  return (
    <div>
      <ActivityHeader kind="Real or fake" prompt={block.prompt} />
      <p className="mt-2 text-[14px] text-ink-muted">Message {i + 1} of {items.length}. Swipe, tap, or use the arrow keys.</p>

      <div
        key={i}
        className="animate-rise mt-6 touch-pan-y select-none rounded-2xl border border-line bg-surface px-5 py-5"
        style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 30}deg)` : undefined, transition: drag.current ? "none" : "transform .2s ease" }}
        onPointerDown={(e) => { if (answer !== null) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX }; }}
        onPointerMove={(e) => { if (drag.current) setDx(e.clientX - drag.current.x); }}
        onPointerUp={() => {
          const d = dx;
          drag.current = null;
          if (Math.abs(d) > 90) decide(d < 0);
          else setDx(0);
        }}
        onPointerCancel={() => { drag.current = null; setDx(0); }}
      >
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand-dark">{card.fromName.charAt(0)}</span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold">{card.fromName}</p>
            <p className="truncate font-mono text-[12.5px] text-ink-muted">{card.from}</p>
          </div>
        </div>
        <p className="mt-4 font-semibold">{card.subject}</p>
        <p className="mt-1 text-[14px] text-ink-muted">{card.preview}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" disabled={answer !== null} onClick={() => decide(true)} className={`option flex items-center justify-center gap-2 font-medium ${answer === true ? (correct ? "!border-correct/40 !bg-correct-soft" : "!border-wrong/40 !bg-wrong-soft") : ""}`}>
          <ArrowLeft size={16} aria-hidden className="text-ink-muted" /> <ShieldAlert size={17} aria-hidden className="text-brand" /> Fake
        </button>
        <button type="button" disabled={answer !== null} onClick={() => decide(false)} className={`option flex items-center justify-center gap-2 font-medium ${answer === false ? (correct ? "!border-correct/40 !bg-correct-soft" : "!border-wrong/40 !bg-wrong-soft") : ""}`}>
          <ShieldCheck size={17} aria-hidden className="text-correct" /> Real <ArrowRight size={16} aria-hidden className="text-ink-muted" />
        </button>
      </div>

      {answer !== null && (
        <div className="mt-4 space-y-3">
          <Feedback tone={correct ? "right" : "wrong"} title={correct ? `Right, it's ${card.phish ? "fake" : "real"}.` : `Not this time. It's ${card.phish ? "fake" : "real"}.`}>
            {card.why}
          </Feedback>
          <button type="button" className="btn-quiet" onClick={next} autoFocus>
            {i + 1 < items.length ? "Next message" : "See your score"} <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
