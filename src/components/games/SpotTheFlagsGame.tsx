"use client";
/**
 * Game B — "Spot the Red Flags"
 * Every phrase in a fake email is tappable. Find all the suspicious ones
 * before the timer runs out; wrong taps are gently flagged (no penalty to score,
 * but they're counted as "false alarms" in the feedback).
 */
import { useEffect, useState } from "react";
import type { Seg } from "@/lib/content";
import { useContent } from "@/lib/content-context";
import { EmailMock } from "../EmailMock";
import { Mascot } from "../Mascot";

const SECONDS = 75;

type Phase = "ready" | "playing" | "done";

export function SpotTheFlagsGame({ onFinish }: { onFinish: (score: number, total: number) => void }) {
  const { spotEmail: email } = useContent();
  const flagIds = Object.keys(email.flags);
  const [phase, setPhase] = useState<Phase>("ready");
  const [found, setFound] = useState<Set<string>>(new Set());
  const [misses, setMisses] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [timeLeft, setTimeLeft] = useState(SECONDS);

  const start = () => {
    setFound(new Set());
    setMisses(new Set());
    setToast(null);
    setTimeLeft(SECONDS);
    setPhase("playing");
  };

  const finish = (f = found) => {
    setPhase("done");
    onFinish(f.size, flagIds.length);
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (phase === "playing" && timeLeft === 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  const tap = (seg: Seg, key: string) => {
    if (phase !== "playing") return;
    if (seg.flag) {
      if (found.has(seg.flag)) return;
      const f = new Set(found).add(seg.flag);
      setFound(f);
      setToast({ ok: true, text: `${email.flags[seg.flag].title} — ${email.flags[seg.flag].explain}` });
      if (f.size === flagIds.length) setTimeout(() => finish(f), 900);
    } else {
      setMisses((m) => new Set(m).add(key));
      setToast({ ok: false, text: "That part looks fine — keep hunting!" });
    }
  };

  const segButton = (seg: Seg, key: string) => {
    const isFound = seg.flag && found.has(seg.flag);
    const isMiss = misses.has(key);
    const reveal = phase === "done" && seg.flag && !isFound;
    return (
      <button
        type="button"
        onClick={() => tap(seg, key)}
        disabled={phase !== "playing"}
        className={`whitespace-pre-line rounded px-0.5 text-left transition-colors ${
          isFound ? "bg-correct-soft font-medium text-correct ring-2 ring-correct" :
          reveal ? "bg-wrong-soft ring-2 ring-wrong" :
          isMiss ? "animate-shake bg-wrong-soft/60" :
          phase === "playing" ? "hover:bg-brand-soft" : ""
        }`}
        aria-label={isFound ? `${seg.text} (red flag found)` : seg.text}
      >
        {seg.text}
      </button>
    );
  };

  if (phase === "ready") {
    return (
      <div className="py-4 text-center">
        <Mascot mood="thinking" size={60} className="mx-auto" />
        <h3 className="mt-2 text-[15px] font-semibold">Spot the Red Flags</h3>
        <p className="mx-auto mt-1 max-w-md text-ink-muted">
          This email hides <strong>{flagIds.length}</strong> red flags. Tap every suspicious part within {SECONDS} seconds.
        </p>
        <button className="btn-primary mt-4" onClick={start}>Start game</button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <span className="font-medium">{found.size}/{flagIds.length} found</span>
        <span className={`tabular-nums ${timeLeft <= 10 && phase === "playing" ? "font-bold text-wrong" : ""}`}>
          {phase === "playing" ? `${timeLeft}s left` : "Finished"}
        </span>
        {phase === "playing" && (
          <button className="btn-ghost" onClick={() => finish()}>I&apos;m done</button>
        )}
      </div>

      <EmailMock
        email={email}
        label="Fake email: tap the suspicious parts"
        renderSeg={segButton}
        renderCta={(cta) => (
          <div>
            {segButton({ text: cta.label, flag: cta.flag || undefined }, "cta")}
            <span className="ml-2 font-mono text-[11px] text-ink-muted">→ {cta.realUrl}</span>
          </div>
        )}
      />

      <div aria-live="polite" className="mt-3 min-h-11">
        {phase === "playing" && toast && (
          <p key={toast.text + found.size + misses.size} className={`animate-pop rounded-lg border px-3 py-2 text-[12.5px] ${toast.ok ? "border-correct/25 bg-correct-soft" : "border-wrong/25 bg-wrong-soft"}`}>
            {toast.text}
          </p>
        )}
      </div>

      {phase === "done" && (
        <div className="animate-pop space-y-3">
          <div className="flex items-center gap-3">
            <Mascot mood={found.size === flagIds.length ? "cheer" : "happy"} size={44} />
            <div>
              <p className="text-[15px] font-semibold">
                {found.size}/{flagIds.length} red flags spotted{found.size === flagIds.length ? " — perfect score" : ""}
              </p>
              <p className="text-[12px] text-ink-muted">{misses.size} false alarm{misses.size === 1 ? "" : "s"} (that&apos;s OK — when in doubt, report!)</p>
            </div>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {flagIds.map((id) => (
              <li key={id} className={`rounded-lg border px-3 py-2 text-[12.5px] ${found.has(id) ? "border-correct/25 bg-correct-soft" : "border-wrong/25 bg-wrong-soft"}`}>
                <p className={`font-semibold ${found.has(id) ? "text-correct" : "text-wrong"}`}>
                  {found.has(id) ? "✓" : "○"} {email.flags[id].title}
                </p>
                <p className="mt-0.5">{email.flags[id].explain}</p>
              </li>
            ))}
          </ul>
          <button className="btn-ghost" onClick={start}>Play again</button>
        </div>
      )}
    </div>
  );
}
