"use client";
/**
 * Course entry. There is no separate welcome page any more: opening the link
 * drops the learner straight into the player — first visit → Lesson 1, a
 * returning learner → the first step they haven't finished (resume).
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useContent } from "@/lib/content-context";
import { useCourse } from "@/lib/progress";
import { buildPath } from "@/lib/path";

export default function CourseEntry() {
  const content = useContent();
  const { token, progress, ready } = useCourse();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    const base = `/t/${token}`;
    // Optional before-course test comes first, once, if the admin configured one.
    if ((content.assessments?.pre?.length ?? 0) > 0 && !progress.preDone) {
      router.replace(`${base}/test/pre`);
      return;
    }
    const path = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow);
    router.replace(path.next?.href ?? path.steps[0]?.href ?? base);
  }, [ready, token, progress, content, router]);

  return (
    <div className="learn grid min-h-screen place-items-center bg-canvas px-6 text-center">
      <div className="flex flex-col items-center">
        {/* Shield with a sweeping ring */}
        <div className="relative grid h-16 w-16 place-items-center">
          <span className="absolute inset-0 rounded-2xl border-2 border-ink/10" aria-hidden />
          <span className="absolute inset-0 animate-spin rounded-2xl border-2 border-transparent border-t-ink [animation-duration:1.1s]" aria-hidden />
          <ShieldCheck size={28} className="text-ink" aria-hidden />
        </div>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
          {content.org.companyName} · Security Awareness
        </p>
        <h1 className="mt-1.5 text-[18px] font-semibold text-ink">Preparing your training…</h1>
        <p className="mt-1 text-[13px] text-ink-muted" role="status" aria-live="polite">
          Loading your lessons and progress securely.
        </p>

        {/* Indeterminate progress shimmer */}
        <div className="mt-6 h-1 w-48 overflow-hidden rounded-full bg-ink/[.08]" aria-hidden>
          <div className="h-full w-1/3 rounded-full bg-ink/70 [animation:lms-loadbar_1.3s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}
