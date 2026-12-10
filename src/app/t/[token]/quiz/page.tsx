"use client";
/** Final quiz. */
import { LearnShell } from "@/components/learn/LearnShell";
import { QuizPlayer } from "@/components/learn/QuizPlayer";
import { PathStepper } from "@/components/learn/PathStepper";

export default function QuizPage() {
  return (
    <LearnShell back wide label={<PathStepper active="quiz" />}>
      <QuizPlayer />
    </LearnShell>
  );
}
