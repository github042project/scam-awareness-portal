"use client";
/**
 * Live course-card preview for the admin editor (image-2 style).
 * Reads the whole content tree from editor state, so it updates as you type.
 * Monochrome — matches the trainee course and the rest of the admin.
 */
import { BookOpen, ShieldCheck } from "lucide-react";
import type { CourseContent } from "@/lib/content";
import { ArtHero } from "@/components/learn/LessonArt";

export function CoursePreviewCard({ content }: { content: CourseContent }) {
  const company = content.org.companyName?.trim() || "Your company";
  const title = content.home.title?.trim() || "Course title";
  const intro = content.home.intro?.trim() || "The one line learners read first.";
  const lessons = content.lessons.filter((l) => !l.hidden).length;

  return (
    <div className="admin-light space-y-2 rounded-2xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Live preview</p>

      <div className="learn overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        {/* Thumbnail band */}
        <div className="relative h-32 border-b border-line bg-gradient-to-br from-canvas to-surface">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2">
            <ArtHero className="h-full w-full" />
          </div>
          <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-semibold">
            <ShieldCheck size={12} aria-hidden /> {company}
          </div>
        </div>

        <div className="p-4">
          <span className="inline-flex rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-muted">Security awareness</span>
          <h3 className="mt-2 text-[17px] font-semibold leading-snug tracking-tight">{title}</h3>
          <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-ink-muted">{intro}</p>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[12px]">
            <span className="flex items-center gap-1.5 text-ink-muted">
              <BookOpen size={13} aria-hidden /> {lessons} {lessons === 1 ? "lesson" : "lessons"} + quiz
            </span>
            <span className="font-medium text-ink-muted">By {content.org.securityTeam?.trim() || "Security team"}</span>
          </div>
        </div>
      </div>

      <p className="px-1 text-[11px] text-ink-muted">
        This is how the course is branded for learners. The title and intro come from the Learning-path section.
      </p>
    </div>
  );
}
