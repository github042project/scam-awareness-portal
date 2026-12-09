"use client";
/**
 * Game A — "Phish or Legit?"
 * Swipe (drag) a card left for PHISH or right for LEGIT, use the buttons,
 * or press ← / →. Each card has a countdown; running out counts as a miss.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { shuffle, type PhishCard } from "@/lib/content";
import { useContent } from "@/lib/content-context";
import { Mascot } from "../Mascot";

const ROUNDS = 10;
const SECONDS = 12;

type Phase = "ready" | "question" | "feedback" | "done";

export function PhishOrLegitGame({ onFinish }: { onFinish: (score: number, total: number) => void }) {
  const { phishCards } = useContent();
  const [deck, setDeck] = useState<PhishCard[]>([]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<{ correct: boolean; timeout: boolean } | null>(null);
  const [drag, setDrag] = useState(0);
  const dragStart = useRef<number | null>(null);

  const start = () => {
    setDeck(shuffle(phishCards).slice(0, ROUNDS));
    setI(0);
    setScore(0);
    setTimeLeft(SECONDS);
    setLast(null);
    setPhase("question");
  };

  const card = deck[i];

  const answer = useCallback(
    (saysPhish: boolean | null) => {
      if (phase !== "question" || !card) return;
      const correct = saysPhish !== null && saysPhish === card.phish;
      if (correct) setScore((s) => s + 1);
      setLast({ correct, timeout: saysPhish === null });
      setDrag(0);
      setPhase("feedback");
    },
    [phase, card],
  );

  const next = () => {
    if (i + 1 >= deck.length) {
      setPhase("done");
      onFinish(score, deck.length);
      return;
    }
    setI(i + 1);
    setTimeLeft(SECONDS);
    setPhase("question");
  };

  // Countdown (only while a question is showing)
  useEffect(() => {
    if (phase !== "question") return;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 0.1)), 100);
    return () => clearInterval(id);
  }, [phase, i]);
  useEffect(() => {
    if (phase === "question" && timeLeft <= 0) answer(null);
  }, [timeLeft, phase, answer]);

  // Keyboard: ← phish, → legit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "question") return;
      if (e.key === "ArrowLeft") answer(true);
      if (e.key === "ArrowRight") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, answer]);

  if (phase === "ready") {
    return (
      <div className="py-4 text-center">
        <Mascot mood="thinking" size={60} className="mx-auto" />
        <h3 className="mt-2 text-[15px] font-semibold">Phish or Legit?</h3>
        <p className="mx-auto mt-1 max-w-md text-ink-muted">
          {Math.min(ROUNDS, phishCards.length)} emails, {SECONDS} seconds each. Swipe left (or press ←) for <strong>Phish</strong>, right (→) for{" "}
          <strong>Legit</strong>.
        </p>
        <button className="btn-primary mt-4" onClick={start}>Start game</button>
      </div>
    );
  }

  if (phase === "done") {
    const great = score >= deck.length * 0.8;
    return (
      <div className="animate-pop py-4 text-center">
        <Mascot mood={great ? "cheer" : "happy"} size={64} className="mx-auto" />
        <h3 className="mt-2 text-[17px] font-semibold">
          {score}/{deck.length} — {great ? "Sharp eyes!" : score >= deck.length / 2 ? "Not bad at all!" : "Tricky, right? Have another go."}
        </h3>
        <button className="btn-ghost mt-4" onClick={start}>Play again</button>
      </div>
    );
  }

  const tilt = Math.max(-1, Math.min(1, drag / 150));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[12px] text-ink-muted">
        <span>Card {i + 1}/{deck.length}</span>
        <span className="font-medium text-ink">Score: {score}</span>
      </div>
      <div className="mb-3 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className={`h-full transition-[width] duration-100 ${timeLeft < 4 ? "bg-wrong" : "bg-brand"}`} style={{ width: `${(timeLeft / SECONDS) * 100}%` }} />
      </div>
      <p className="sr-only" aria-live="polite">{phase === "question" ? `${Math.ceil(timeLeft)} seconds left` : ""}</p>

      <div className="relative mx-auto max-w-md">
        {/* swipe hints */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 -left-2 flex items-center text-2xl" style={{ opacity: Math.max(0, -tilt) }}><span className="rounded border border-wrong/30 bg-wrong-soft px-1.5 py-0.5 text-[11px] font-semibold text-wrong">PHISH</span></div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 -right-2 flex items-center text-2xl" style={{ opacity: Math.max(0, tilt) }}><span className="rounded border border-correct/30 bg-correct-soft px-1.5 py-0.5 text-[11px] font-semibold text-correct">LEGIT</span></div>

        <div
          key={card.id}
          className={`card animate-slide-fwd touch-pan-y select-none p-4 shadow-sm ${phase === "question" ? "cursor-grab active:cursor-grabbing" : ""}`}
          style={{ transform: `translateX(${drag}px) rotate(${tilt * 8}deg)`, transition: dragStart.current === null ? "transform .2s" : "none" }}
          onPointerDown={(e) => {
            if (phase !== "question") return;
            dragStart.current = e.clientX;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => dragStart.current !== null && setDrag(e.clientX - dragStart.current)}
          onPointerUp={() => {
            const d = drag;
            dragStart.current = null;
            if (d < -100) answer(true);
            else if (d > 100) answer(false);
            else setDrag(0);
          }}
          aria-label={`Email from ${card.fromName}, ${card.from}. Subject: ${card.subject}. ${card.preview}`}
        >
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand-dark">{card.fromName.charAt(0)}</span>
            <div className="min-w-0">
              <p className="font-semibold">{card.fromName}</p>
              <p className="truncate font-mono text-[11px] text-ink-muted">{card.from}</p>
            </div>
          </div>
          <p className="mt-3 font-semibold">{card.subject}</p>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">{card.preview}</p>
        </div>
      </div>

      {phase === "question" ? (
        <div className="mt-4 flex justify-center gap-2">
          <button className="btn-ghost min-w-28 hover:!border-wrong/40 hover:!bg-wrong-soft" onClick={() => answer(true)}>Phish <kbd className="rounded border border-line px-1 text-[10px] text-ink-muted">←</kbd></button>
          <button className="btn-ghost min-w-28 hover:!border-correct/40 hover:!bg-correct-soft" onClick={() => answer(false)}>Legit <kbd className="rounded border border-line px-1 text-[10px] text-ink-muted">→</kbd></button>
        </div>
      ) : (
        last && (
          <div aria-live="polite" className={`mx-auto mt-4 max-w-md animate-pop rounded-lg border px-3 py-2.5 ${last.correct ? "border-correct/25 bg-correct-soft" : "border-wrong/25 bg-wrong-soft"}`}>
            <p className={`font-semibold ${last.correct ? "text-correct" : "text-wrong"}`}>
              {last.timeout ? "Time's up" : last.correct ? "Correct" : "Not quite — you got hooked"} — it was {card.phish ? "PHISH" : "LEGIT"}.
            </p>
            <p className="mt-0.5 text-[12.5px]">{card.why}</p>
            <div className="mt-2 text-right">
              <button className="btn-primary" onClick={next} autoFocus>
                {i + 1 >= deck.length ? "See score" : "Next card →"}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
