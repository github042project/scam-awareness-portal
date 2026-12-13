"use client";
/** Before/after knowledge test (optional feature), inside the LMS shell. */
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { LmsShell } from "@/components/learn/LmsShell";
import { AssessmentPlayer } from "@/components/learn/AssessmentPlayer";
import { useContent } from "@/lib/content-context";
import { useCourse } from "@/lib/progress";

export default function TestPage() {
  const router = useRouter();
  const { token, progress, ready } = useCourse();
  const content = useContent();
  const kindParam = String(useParams().kind ?? "");
  const kind: "pre" | "post" | null = kindParam === "pre" || kindParam === "post" ? kindParam : null;

  const base = `/t/${token}`;
  const questions = kind ? content.assessments?.[kind] ?? [] : [];
  const alreadyDone = kind === "pre" ? progress.preDone : kind === "post" ? progress.postDone : false;
  // Post-test is only for people who finished the quiz.
  const blocked = kind === "post" && !progress.quizPassed;
  const onwardHref = kind === "post" ? `${base}/certificate` : base;

  useEffect(() => {
    if (!ready) return;
    if (!kind || questions.length === 0 || alreadyDone || blocked) router.replace(onwardHref === base && blocked ? base : onwardHref);
  }, [ready, kind, questions.length, alreadyDone, blocked, onwardHref, base, router]);

  const show = ready && kind && questions.length > 0 && !alreadyDone && !blocked;

  return (
    <LmsShell active={{ key: kind === "post" ? "quiz" : "pre" }}>
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        {show ? (
          <AssessmentPlayer
            kind={kind}
            title="Quick knowledge check"
            intro={kind === "pre" ? "A few questions before we start, to see what you already know." : "The same kind of questions — let's see what's changed."}
            questions={questions}
            onwardHref={onwardHref}
            onwardLabel={kind === "post" ? "Get your certificate" : "Start the lessons"}
          />
        ) : (
          <p className="py-10 text-center text-ink-muted">Loading…</p>
        )}
      </div>
    </LmsShell>
  );
}
