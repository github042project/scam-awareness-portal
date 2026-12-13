"use client";
/**
 * A short before/after knowledge test (multiple-choice only). One question per
 * screen with immediate feedback, then a score. The result is stored server-side
 * (kind "pre" | "post") so the dashboard can measure learning gain. No retakes.
 */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import type { QuizQ } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { Feedback } from "./Feedback";

type ChoiceQ = Extract<QuizQ, { kind: "choice" }>;

export function AssessmentPlayer({ kind, title, intro, questions, onwardHref, onwardLabel }: {
  kind: "pre" | "post";
  title: string;
  intro: string;
  questions: QuizQ[];
  onwardHref: string;
  onwardLabel: string;
}) {
  const { token, update } = useCourse();
  const router = useRouter();
  const items = questions.filter((q): q is ChoiceQ => q.kind === "choice");

  const [stage, setStage] = useState<"intro" | "q" | "done">("intro");
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [correct, setCorrect] = useState(0);
  const startedAt = useRef(0);

  const q = items[i];
  const score = items.length ? Math.round((correct / items.length) * 100) : 0;

  const begin = () => { startedAt.current = Date.now(); setStage("q"); };

  const submit = (choice: number) => {
    if (submitted) return;
    setPicked(choice);
    setSubmitted(true);
    if (choice === q.answer) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (i + 1 < items.length) {
      setI(i + 1);
      setPicked(null);
      setSubmitted(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const finalScore = Math.round((correct / items.length) * 100);
    update(() => (kind === "pre" ? { preDone: true, preScore: finalScore } : { postDone: true, postScore: finalScore }));
    try {
      void fetch("/api/quiz-attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, kind, score: finalScore, passed: true, durationMs: startedAt.current ? Date.now() - startedAt.current : 0 }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {}
    setStage("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!items.length) {
    return (
      <div className="animate-rise mx-auto max-w-[632px] text-center">
        <p className="text-ink-muted">This test has no questions yet.</p>
        <button type="button" className="btn-cta mt-6" onClick={() => router.push(onwardHref)}>{onwardLabel}</button>
      </div>
    );
  }

  if (stage === "intro") {
    return (
      <div className="animate-rise mx-auto max-w-[632px]">
        <p className="text-[13px] font-medium text-ink-muted">{kind === "pre" ? "Before you start" : "One last check"}</p>
        <h1 className="mt-3 text-[22px] font-semibold leading-tight tracking-tight">{title}</h1>
        <p className="mt-3 text-ink-muted">{intro}</p>
        <ul className="mt-6 space-y-2 text-[14px]">
          <li className="flex gap-2"><Check size={17} aria-hidden className="mt-0.5 text-brand" /> {items.length} quick questions</li>
          <li className="flex gap-2"><Check size={17} aria-hidden className="mt-0.5 text-brand" /> {kind === "pre" ? "It just sets a baseline — answers aren't graded against you." : "This shows how much the course helped."}</li>
        </ul>
        <button type="button" className="btn-cta group mt-8 w-full sm:w-auto" onClick={begin}>
          Start <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div className="animate-rise mx-auto max-w-[632px] text-center">
        <p className="mt-2 text-[36px] font-semibold leading-none tracking-tight tabular-nums">{score}%</p>
        <p className="mt-2 text-ink-muted">{correct} of {items.length} correct</p>
        <h1 className="mt-6 text-[20px] font-semibold tracking-tight">{kind === "pre" ? "Thanks — let's begin" : "All done!"}</h1>
        <p className="mx-auto mt-2 max-w-md text-ink-muted">
          {kind === "pre" ? "Now work through the lessons. You'll take a short test again at the end." : "Your before and after scores let the security team see how much the course helped."}
        </p>
        <button type="button" className="btn-cta mt-8" onClick={() => router.push(onwardHref)}>{onwardLabel}</button>
      </div>
    );
  }

  const isRight = submitted && picked === q.answer;
  return (
    <div className="mx-auto max-w-[632px]">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium">Question {i + 1} of {items.length}</span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {items.map((_, n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full ${n < i ? "bg-brand" : n === i ? "bg-brand/60" : "bg-ink/[.07]"}`} />
        ))}
      </div>

      <h1 key={q.id} className="animate-rise mt-8 text-[18px] font-semibold leading-snug tracking-tight">{q.q}</h1>

      <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Answers">
        {q.options.map((opt, n) => {
          const chosen = picked === n;
          const style = submitted ? (n === q.answer ? "!border-correct/40 !bg-correct-soft" : chosen ? "!border-wrong/40 !bg-wrong-soft" : "opacity-70") : "";
          return (
            <button key={n} type="button" role="radio" aria-checked={chosen} disabled={submitted} onClick={() => submit(n)} className={`option flex items-center gap-3 ${style}`}>
              <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-[12px] font-semibold text-ink-muted">{String.fromCharCode(65 + n)}</span>
              <span className="flex-1">{opt}</span>
              {submitted && n === q.answer && <Check size={18} aria-hidden className="text-correct" strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-4">
        {submitted && (
          <Feedback tone={isRight ? "right" : "wrong"} title={isRight ? "Correct!" : "Not quite"}>{q.explain}</Feedback>
        )}
        <div className="flex justify-end border-t border-line pt-6">
          {submitted ? (
            <button type="button" className="btn-cta group" onClick={next} autoFocus>
              {i + 1 < items.length ? "Next question" : "See your result"}
              <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </button>
          ) : (
            <span className="text-[13px] text-ink-muted">Pick an answer</span>
          )}
        </div>
      </div>
    </div>
  );
}
