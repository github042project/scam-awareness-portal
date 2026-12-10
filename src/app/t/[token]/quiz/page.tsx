"use client";
/** Final quiz. */
import { useContent } from "@/lib/content-context";
import { LearnShell } from "@/components/learn/LearnShell";
import { QuizPlayer } from "@/components/learn/QuizPlayer";

export default function QuizPage() {
  const { quizPage } = useContent();
  return (
    <LearnShell back wide label={quizPage.title}>
      <QuizPlayer />
    </LearnShell>
  );
}
