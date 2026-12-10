"use client";
/** Course home: the Learning Path. */
import { LearnShell } from "@/components/learn/LearnShell";
import { LearningPath } from "@/components/learn/LearningPath";
import { PathHelpRail, PathProgressRail } from "@/components/learn/LessonRails";

export default function PathPage() {
  return (
    <LearnShell rails={{ left: <PathProgressRail />, right: <PathHelpRail /> }}>
      <LearningPath />
    </LearnShell>
  );
}
