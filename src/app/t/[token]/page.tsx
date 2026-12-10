"use client";
/** Course home: the Learning Path. */
import { LearnShell } from "@/components/learn/LearnShell";
import { LearningPath } from "@/components/learn/LearningPath";

export default function PathPage() {
  return (
    <LearnShell>
      <LearningPath />
    </LearnShell>
  );
}
