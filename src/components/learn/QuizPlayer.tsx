"use client";
/**
 * QuizPlayer
 * ==========================================================================
 * The final quiz, one question per screen:
 *   intro → questions (feedback after each) → result
 * Email-anatomy questions use the mock email ("tap the sender address",
 * "select 3 red flags", "where does this link really go?"), mixed with
 * short multiple-choice and scenario questions. Retakes are unlimited.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Download, Lock, RotateCcw, Trophy } from "lucide-react";
import { EMAIL_PARTS, type EmailPart, type QuizQ } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { buildPath } from "@/lib/path";
import { buildAttempt } from "@/lib/quiz";
import { ArtHero } from "./LessonArt";
import { Feedback } from "./Feedback";
import { QuizEmail, segForKey } from "./QuizEmail";

type Answer = { choice?: number; part?: EmailPart; flags?: string[] };

export function QuizPlayer() {
  const { token, progress, update, track } = useCourse();
  const content = useContent();
  const { quizEmail: email, quizPage } = content;
  // Hidden questions / lessons are kept in the editor but never shown to trainees.
  const lessons = content.lessons.filter((l) => !l.hidden);
  const base = `/t/${token}`;

  const poolSize = quizPage.poolSize && quizPage.poolSize > 0 ? quizPage.poolSize : 0;
  const maxAttempts = quizPage.maxAttempts ?? 0;

  const [stage, setStage] = useState<"intro" | "question" | "result">("intro");
  const [i, setI] = useState(0);
  const [draft, setDraft] = useState<Answer>({});
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  // Each attempt draws a fresh random set from the bank; bump the seed to redraw.
  const [attemptSeed, setAttemptSeed] = useState(0);
  const startedAt = useRef(0);
  const quiz = useMemo(
    () => buildAttempt(content.quiz.filter((qq) => !qq.hidden), poolSize),
    [content.quiz, poolSize, attemptSeed],
  );

  const attemptsUsed = progress.quizAttempts;
  const exhausted = maxAttempts > 0 && attemptsUsed >= maxAttempts && !progress.quizPassed;

  const q = quiz[i];
  const feedbackRef = useRef<HTMLDivElement>(null);

  // Bring the feedback (and the Next button) into view after answering
  useEffect(() => {
    if (submitted) feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [submitted]);

  const isCorrect = (q: QuizQ, a: Answer) => {
    if (q.kind === "choice") return a.choice === q.answer;
    if (q.kind === "part") return a.part === q.part;
    const picked = a.flags ?? [];
    const flags = picked.map((k) => segForKey(email, k)?.flag).filter((f): f is string => Boolean(f && email.flags[f]));
    return flags.length === picked.length && new Set(flags).size >= Math.min(q.need, Object.keys(email.flags).length);
  };

  const ready =
    q?.kind === "choice" ? draft.choice !== undefined : q?.kind === "part" ? draft.part !== undefined : (draft.flags?.length ?? 0) >= (q?.kind === "flags" ? q.need : 1);

  const submit = (a: Answer = draft) => {
    setDraft(a);
    setSubmitted(true);
    setResults((r) => [...r, isCorrect(q, a)]);
  };

  const next = () => {
    if (i + 1 < quiz.length) {
      setI(i + 1);
      setDraft({});
      setSubmitted(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const score = Math.round((results.filter(Boolean).length / quiz.length) * 100);
    const passed = score >= quizPage.passMark;
    update((p) => ({ quizBest: Math.max(p.quizBest ?? 0, score), quizPassed: p.quizPassed || passed, quizAttempts: p.quizAttempts + 1 }));
    if (passed) track("quiz_passed", String(score));
    // Store the full attempt (score, pass/fail, time) for reporting + the retake limit.
    try {
      void fetch("/api/quiz-attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, kind: "quiz", score, passed, durationMs: startedAt.current ? Date.now() - startedAt.current : 0 }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {}
    setStage("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const begin = () => {
    startedAt.current = Date.now();
    setStage("question");
  };

  const restart = () => {
    if (exhausted) return;
    setI(0);
    setDraft({});
    setSubmitted(false);
    setResults([]);
    setAttemptSeed((s) => s + 1); // redraw a fresh random set
    startedAt.current = Date.now();
    setStage("question");
  };

  /* ---------------- intro ---------------- */
  if (stage === "intro") {
    const path = buildPath(content.lessons, progress, base, { title: quizPage.title, summary: "" }, content.flow);
    const quizIdx = path.steps.findIndex((s) => s.kind === "quiz");
    const stepsLeft = path.steps.slice(0, quizIdx).filter((s) => s.status !== "done").length;
    return (
      <div className="animate-rise mx-auto max-w-[632px]">
        <div className="group relative mb-6 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-canvas to-surface">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[42%]">
            <ArtHero className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.05]" />
          </div>
          <div className="relative px-5 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Final step</p>
            <h1 className="mt-1 text-[22px] font-semibold leading-tight tracking-tight">{quizPage.title}</h1>
          </div>
        </div>
        <p className="mt-3 text-ink-muted">{quizPage.intro}</p>
        <ul className="mt-6 space-y-2 text-[14px]">
          <li className="flex gap-2"><Check size={17} aria-hidden className="mt-0.5 text-brand" /> {quiz.length} questions, about {Math.max(2, Math.round(quiz.length * 0.4))} minutes</li>
          <li className="flex gap-2"><Check size={17} aria-hidden className="mt-0.5 text-brand" /> Score {quizPage.passMark}% or more to pass</li>
          {maxAttempts > 0 && <li className="flex gap-2"><Check size={17} aria-hidden className="mt-0.5 text-brand" /> Up to {maxAttempts} attempt{maxAttempts > 1 ? "s" : ""} ({Math.max(0, maxAttempts - attemptsUsed)} left)</li>}
          <li className="flex gap-2"><Check size={17} aria-hidden className="mt-0.5 text-brand" /> Some questions use a practice email</li>
        </ul>
        {stepsLeft > 0 && (
          <div className="mt-6">
            <Feedback tone="info" title={`You have ${stepsLeft} step${stepsLeft > 1 ? "s" : ""} left first`}>
              The quiz opens once the earlier steps are done.{" "}
              {path.next && <Link className="font-medium text-brand-dark underline underline-offset-2" href={path.next.href}>Go to {path.next.title}</Link>}
            </Feedback>
          </div>
        )}
        {exhausted ? (
          <div className="mt-6">
            <Feedback tone="info" title="No attempts left">
              You&apos;ve used all {maxAttempts} attempts without passing. Please contact {content.org.securityTeam} to reopen the quiz.
            </Feedback>
          </div>
        ) : (
          <button type="button" className="btn-cta group mt-8 w-full sm:w-auto" disabled={stepsLeft > 0} onClick={begin}>
            Start the quiz <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    );
  }

  /* ---------------- result ---------------- */
  if (stage === "result") {
    const correct = results.filter(Boolean).length;
    const score = Math.round((correct / quiz.length) * 100);
    const passed = score >= quizPage.passMark;
    return (
      <div className="animate-rise mx-auto max-w-[632px] text-center">
        <span className={`animate-pop mx-auto grid h-16 w-16 place-items-center rounded-full ${passed ? "bg-correct-soft text-correct" : "bg-brand-soft text-brand"}`}>
          {passed ? <Trophy size={28} aria-hidden /> : <RotateCcw size={26} aria-hidden />}
        </span>
        <p className="mt-6 text-[36px] font-semibold leading-none tracking-tight tabular-nums">{score}%</p>
        <p className="mt-2 text-ink-muted">{correct} of {quiz.length} correct</p>
        <h1 className="mt-6 text-[20px] font-semibold tracking-tight">{passed ? "You passed. Well done!" : "Almost there"}</h1>
        <p className="mx-auto mt-2 max-w-md text-ink-muted">
          {passed
            ? "You can now spot the signs and know what to do. That's the whole course done."
            : `You need ${quizPage.passMark}% to pass. Have another go: the explanations will help.`}
        </p>

        <div className="mx-auto mt-8 max-w-md rounded-xl border border-line bg-surface p-5 text-left">
          <p className="text-[12px] font-medium text-ink-muted">What to remember</p>
          <ul className="mt-3 space-y-2.5 text-[14.5px]">
            {lessons.map((l) => (
              <li key={l.slug} className="flex gap-2.5"><Check size={17} aria-hidden className="mt-0.5 shrink-0 text-brand" /> {l.takeaway}</li>
            ))}
          </ul>
        </div>

        {!passed && exhausted && (
          <div className="mx-auto mt-6 max-w-md">
            <Feedback tone="info" title="No attempts left">
              You&apos;ve used all {maxAttempts} attempts. Please contact {content.org.securityTeam} to reopen the quiz.
            </Feedback>
          </div>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {passed ? (
            (content.assessments?.post?.length ?? 0) > 0 && !progress.postDone ? (
              <Link href={`${base}/test/post`} className="btn-cta">Take the quick after-test</Link>
            ) : (
              <>
                <Link href={`${base}/certificate`} className="btn-cta">Get your certificate</Link>
                <Link href={base} className="btn-quiet">Back to your path</Link>
              </>
            )
          ) : exhausted ? (
            <Link href={base} className="btn-cta"><Lock size={16} aria-hidden /> Review the lessons</Link>
          ) : (
            <>
              <button type="button" className="btn-cta" onClick={restart}><RotateCcw size={17} aria-hidden /> Try again</button>
              <Link href={base} className="btn-quiet">Review the lessons</Link>
            </>
          )}
        </div>
        <a href={`${base}/summary`} target="_blank" rel="noopener" className="mt-5 inline-flex items-center gap-2 text-[13.5px] font-medium text-brand hover:underline">
          <Download size={15} aria-hidden /> Download the course cheat-sheet (PDF)
        </a>
      </div>
    );
  }

  /* ---------------- question ---------------- */
  const correctNow = submitted && results[i];
  const showsEmail = q.kind !== "choice" || q.withEmail;
  const flagsPicked = draft.flags ?? [];

  return (
    <div>
      <div className="mx-auto max-w-[632px]">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium">Question {i + 1} of {quiz.length}</span>
          {q.kind !== "choice" && <span className="text-ink-muted">Email anatomy</span>}
        </div>
        <div className="mt-2 flex gap-1" aria-hidden>
          {quiz.map((_, n) => (
            <span key={n} className={`h-1.5 flex-1 rounded-full ${n < i ? (results[n] ? "bg-brand" : "bg-brand/40") : n === i ? "bg-brand/60" : "bg-ink/[.07]"}`} />
          ))}
        </div>

        <h1 key={q.id} className="animate-rise mt-8 text-[18px] font-semibold leading-snug tracking-tight">{q.q}</h1>
        {q.kind === "choice" && q.scenario && (
          <p className="mt-4 rounded-xl border-l-4 border-brand/50 bg-surface px-4 py-3 text-[15px]">{q.scenario}</p>
        )}
        {q.kind === "flags" && !submitted && (
          <p className="mt-2 text-[14px] text-ink-muted">{flagsPicked.length} of {q.need} selected. Tap again to unselect.</p>
        )}
        {q.kind === "part" && !submitted && <p className="mt-2 text-[14px] text-ink-muted">Tap a part of the email.</p>}
      </div>

      {showsEmail && (
        <div className="mx-auto mt-6 max-w-3xl">
          {q.kind === "part" ? (
            <QuizEmail mode="part" email={email} picked={draft.part ?? null} answer={q.part} reveal={submitted} onPick={(p) => !submitted && submit({ part: p })} />
          ) : q.kind === "flags" ? (
            <QuizEmail
              mode="flags"
              email={email}
              picked={flagsPicked}
              max={q.need}
              reveal={submitted}
              onToggle={(k) => setDraft({ flags: flagsPicked.includes(k) ? flagsPicked.filter((x) => x !== k) : [...flagsPicked, k] })}
            />
          ) : (
            <QuizEmail mode="view" email={email} />
          )}
        </div>
      )}

      <div className="mx-auto max-w-[632px]">
        {q.kind === "choice" && (
          <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Answers">
            {q.options.map((opt, n) => {
              const picked = draft.choice === n;
              const style = submitted
                ? n === q.answer
                  ? "!border-correct/40 !bg-correct-soft"
                  : picked
                    ? "!border-wrong/40 !bg-wrong-soft"
                    : "opacity-70"
                : "";
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  disabled={submitted}
                  onClick={() => submit({ choice: n })}
                  className={`option flex items-center gap-3 ${style}`}
                >
                  <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-[12px] font-semibold text-ink-muted">
                    {String.fromCharCode(65 + n)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {submitted && n === q.answer && <Check size={18} aria-hidden className="text-correct" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        )}

        <div ref={feedbackRef} className="mt-6 space-y-4 scroll-mb-6">
          {submitted ? (
            <Feedback
              tone={correctNow ? "right" : "wrong"}
              title={correctNow ? "Correct!" : q.kind === "part" ? `Not quite. The answer is the ${EMAIL_PARTS[q.part].toLowerCase()}.` : "Not quite"}
            >
              {q.explain}
            </Feedback>
          ) : null}

          <div className="flex justify-end border-t border-line pt-6">
            {submitted ? (
              <button type="button" className="btn-cta group" onClick={next} autoFocus>
                {i + 1 < quiz.length ? "Next question" : "See your result"}
                <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </button>
            ) : q.kind === "flags" ? (
              <button type="button" className="btn-cta" disabled={!ready} onClick={() => submit()}>Check answer</button>
            ) : (
              <span className="text-[13px] text-ink-muted">{q.kind === "part" ? "Tap the email to answer" : "Pick an answer"}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
