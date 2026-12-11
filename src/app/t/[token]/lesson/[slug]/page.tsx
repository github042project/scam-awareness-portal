"use client";
/** One lesson, stepped through screen by screen. */
import { use } from "react";
import { notFound } from "next/navigation";
import { useContent } from "@/lib/content-context";
import { LessonPlayer } from "@/components/learn/LessonPlayer";

export default function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const lesson = useContent().lessons.find((l) => l.slug === slug);
  if (!lesson || lesson.hidden) notFound();
  return <LessonPlayer key={lesson.slug} lesson={lesson} />;
}
