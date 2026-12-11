"use client";
/** Final quiz, inside the LMS player shell. */
import { LmsShell } from "@/components/learn/LmsShell";
import { QuizPlayer } from "@/components/learn/QuizPlayer";

export default function QuizPage() {
  return (
    <LmsShell active={{ key: "quiz" }}>
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <QuizPlayer />
      </div>
    </LmsShell>
  );
}
