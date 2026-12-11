"use client";
/**
 * Course entry. There is no separate welcome page any more: opening the link
 * drops the learner straight into the player — first visit → Lesson 1, a
 * returning learner → the first step they haven't finished (resume).
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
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
    const path = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow);
    router.replace(path.next?.href ?? path.steps[0]?.href ?? base);
  }, [ready, token, progress, content, router]);

  return (
    <div className="learn grid min-h-screen place-items-center bg-canvas text-ink-muted">
      <span className="inline-flex items-center gap-2 text-[14px]">
        <Loader2 size={18} className="animate-spin" aria-hidden /> Loading your course…
      </span>
    </div>
  );
}
