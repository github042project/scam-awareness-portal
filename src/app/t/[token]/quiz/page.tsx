"use client";
/** Step 6 — 10 random questions from the pool, 80% to pass, retry on fail. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { shuffle, type QuizQ } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { PageHeader } from "@/components/shell/PageHeader";
import { Slide } from "@/components/shell/Slide";
import { Mascot } from "@/components/Mascot";
import { Confetti } from "@/components/Confetti";

export default function QuizPage() {
  const { token, progress, update, track } = useCourse();
  const { quizPool, quizPage } = useContent();
  const { quizLength, passMark } = quizPage;
  const [questions, setQuestions] = useState<QuizQ[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);

  // Draw on the client only (random → avoids hydration mismatch)
  const start = () => {
    // Shuffle questions AND each question's options (remapping the answer index),
    // so answer position carries no pattern.
    setQuestions(
      shuffle(quizPool)
        .slice(0, quizLength)
        .map((q) => {
          const order = shuffle(q.options.map((_, n) => n));
          return { ...q, options: order.map((n) => q.options[n]), answer: order.indexOf(q.answer) };
        }),
    );
    setI(0);
    setPicked(null);
    setAnswers([]);
    setFinished(false);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(start, []);

  if (!questions.length) return null;

  const q = questions[i];
  const correctCount = answers.filter((a, n) => a === questions[n].answer).length;
  const score = Math.round((correctCount / questions.length) * 100);
  const passed = score >= passMark;

  const choose = (opt: number) => {
    if (picked !== null) return;
    setPicked(opt);
    setAnswers((a) => [...a, opt]);
  };

  const next = () => {
    if (i + 1 < questions.length) {
      setI(i + 1);
      setPicked(null);
      return;
    }
    setFinished(true);
    const finalCorrect = answers.filter((a, n) => a === questions[n].answer).length;
    const finalScore = Math.round((finalCorrect / questions.length) * 100);
    update((p) => ({ quizBest: Math.max(p.quizBest ?? 0, finalScore), quizPassed: p.quizPassed || finalScore >= passMark }));
    if (finalScore >= passMark) {
      // Wait for the server to record the pass — the certificate page checks it
      setSaving(true);
      track("quiz_passed", String(finalScore)).finally(() => setSaving(false));
    }
  };

  if (finished) {
    const wrong = questions.map((qq, n) => ({ qq, a: answers[n] })).filter(({ qq, a }) => a !== qq.answer);
    return (
      <div className="card mx-auto max-w-2xl animate-rise p-6 text-center">
        {passed && <Confetti />}
        <Mascot mood={passed ? "cheer" : "oops"} size={76} className="mx-auto" />
        <h1 className="mt-3 text-xl font-semibold tracking-tight">{passed ? "You passed" : "So close — let's try again"}</h1>
        <p className="mt-1 text-[14px]">
          You scored <strong className={passed ? "text-correct" : "text-wrong"}>{score}%</strong> ({correctCount}/{questions.length}). Pass mark is {passMark}%.
        </p>
        {wrong.length > 0 && (
          <div className="mt-5 space-y-2 text-left">
            <h2 className="text-[14px] font-semibold">Quick review</h2>
            {wrong.map(({ qq, a }) => (
              <div key={qq.id} className="rounded-lg border border-wrong/25 bg-wrong-soft px-3 py-2.5 text-[12.5px]">
                <p className="font-semibold">{qq.q}</p>
                <p className="mt-1">
                  You said: <span className="text-wrong">{qq.options[a]}</span> · Answer: <span className="font-semibold text-correct">{qq.options[qq.answer]}</span>
                </p>
                <p className="mt-1 text-ink-muted">{qq.explain}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {passed ? (
            saving ? (
              <span className="btn-primary opacity-60">Saving your result…</span>
            ) : (
              <Link href={`/t/${token}/certificate`} className="btn-primary">Get your certificate →</Link>
            )
          ) : (
            <>
              <button onClick={start} className="btn-primary">Retry with new questions</button>
              <Link href={`/t/${token}/lessons`} className="btn-ghost">Review lessons</Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const isCorrect = picked === q.answer;
  return (
    <div>
    <PageHeader eyebrow="Step 5 · Quiz" title={quizPage.title} intro={quizPage.intro} icon={ClipboardCheck}
      aside={
        <div className="rounded-md border border-line bg-surface px-3 py-1.5 text-center">
          <p className="text-[15px] font-semibold leading-tight tabular-nums">{i + 1}<span className="text-[12px] font-normal text-ink-muted">/{questions.length}</span></p>
          <p className="text-[11px] text-ink-muted">question</p>
        </div>
      }
    />
    <div className="mx-auto mt-4 max-w-3xl">
      <div className="flex items-center justify-between text-[12px] text-ink-muted">
        <span>Question {i + 1} of {questions.length}</span>
        <span>{progress.quizPassed ? `Best: ${progress.quizBest}% ✓` : `Pass mark ${passMark}%`}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Quiz progress" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={questions.length}>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((i + (picked !== null ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <Slide index={i} id={q.id + i} className="mt-3">
      <fieldset className="card p-5">
        <legend className="sr-only">Question {i + 1}</legend>
        <h1 className="text-[16px] font-semibold leading-snug">{q.q}</h1>
        <div className="mt-4 grid gap-1.5" role="radiogroup" aria-label="Answer options">
          {q.options.map((opt, n) => {
            const state =
              picked === null ? "idle" : n === q.answer ? "correct" : n === picked ? "wrong" : "dim";
            return (
              <button
                key={n}
                role="radio"
                aria-checked={picked === n}
                disabled={picked !== null}
                onClick={() => choose(n)}
                className={`group flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                  state === "idle" ? "border-line hover:border-ink/25 hover:bg-canvas" :
                  state === "correct" ? "border-correct bg-correct-soft" :
                  state === "wrong" ? "animate-shake border-wrong bg-wrong-soft" : "border-line opacity-60"
                }`}
              >
                <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded border border-line bg-surface text-[11px] font-semibold text-ink-muted transition-colors group-hover:border-ink/30 group-hover:text-ink">
                  {state === "correct" ? "✓" : state === "wrong" ? "✗" : String.fromCharCode(65 + n)}
                </span>
                {opt}
              </button>
            );
          })}
        </div>

        <div aria-live="polite">
          {picked !== null && (
            <div className={`mt-4 rounded-lg border px-3 py-2.5 text-[12.5px] ${isCorrect ? "border-correct/25 bg-correct-soft" : "border-wrong/25 bg-wrong-soft"}`}>
              <p className={`font-semibold ${isCorrect ? "text-correct" : "text-wrong"}`}>
                {isCorrect ? "Correct! Nicely spotted." : "Not quite — here's why:"}
              </p>
              <p className="mt-0.5">{q.explain}</p>
            </div>
          )}
        </div>
        {picked !== null && (
          <div className="mt-4 text-right">
            <button className="btn-primary" onClick={next} autoFocus>
              {i + 1 < questions.length ? "Next question →" : "See my score"}
            </button>
          </div>
        )}
      </fieldset>
      </Slide>
    </div>
    </div>
  );
}
