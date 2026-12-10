"use client";
/**
 * LearnShell
 * ==========================================================================
 * The frame around every learner page: a slim top bar, one centred column
 * and a one-line footer. No sidebar, so each screen has a single focus.
 *
 *   back   → optional "← Your path" link on the left of the top bar
 *   label  → optional context on the right ("Lesson 2 of 4")
 *   wide   → a wider column for screens with an email mock-up
 *   rails  → optional side panels, shown beside the column on wide screens
 *            (1140px+) and hidden below that, so the focus stays single
 * On the path itself (no back link) the right side offers "Sign out".
 */
import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { BrandLogo } from "@/components/BrandLogo";
import { signOut } from "@/app/sign-in-actions";
import { LearnBackground } from "./LearnBackground";
import { SoundToggle, UiSounds } from "./UiSounds";

export function LearnShell({ children, back, label, wide = false, rails }: {
  children: React.ReactNode;
  back?: boolean;
  label?: React.ReactNode;
  wide?: boolean;
  rails?: { left: React.ReactNode; right: React.ReactNode };
}) {
  const { token, track } = useCourse();
  const content = useContent();
  const base = `/t/${token}`;

  // Opening any course page counts as "started" (the server ignores repeats).
  useEffect(() => {
    track("link_clicked");
  }, [track]);

  return (
    <div className="learn flex min-h-screen flex-col">
      <LearnBackground />
      <UiSounds />
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-4 px-5">
          {back ? (
            <Link href={base} className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[14px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink">
              <ArrowLeft size={16} aria-hidden /> Your path
            </Link>
          ) : (
            <Link href={base} aria-label="Your learning path">
              <BrandLogo name={content.org.companyName} />
            </Link>
          )}
          <div className="flex items-center gap-2 sm:gap-3">
            {label ? (
              <div className="text-[13px] text-ink-muted">{label}</div>
            ) : (
              !back && (
                <form action={signOut}>
                  <button className="rounded-lg px-2 py-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink">
                    Sign out
                  </button>
                </form>
              )
            )}
            <span aria-hidden className="h-5 w-px bg-line" />
            <div className="-mr-2"><SoundToggle /></div>
          </div>
        </div>
      </header>

      {rails ? (
        <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 sm:py-14 min-[1140px]:max-w-[1240px]">
          <div className="min-[1140px]:grid min-[1140px]:grid-cols-[minmax(0,1fr)_minmax(0,660px)_minmax(0,1fr)] min-[1140px]:gap-8">
            <aside className="hidden min-[1140px]:block" aria-label="Progress">
              <div className="sticky top-24">{rails.left}</div>
            </aside>
            <div className="min-w-0">{children}</div>
            <aside className="hidden min-[1140px]:block" aria-label="Help and progress">
              <div className="sticky top-24">{rails.right}</div>
            </aside>
          </div>
        </main>
      ) : (
        <main id="main" className={`mx-auto w-full flex-1 px-5 py-10 sm:py-14 ${wide ? "max-w-4xl" : "max-w-2xl"}`}>
          {children}
        </main>
      )}

      <footer className="px-5 pb-8 text-center text-[12px] text-ink-muted">
        {content.footer} {content.home.privacyNote}
      </footer>
    </div>
  );
}
