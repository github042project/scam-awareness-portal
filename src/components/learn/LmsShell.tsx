"use client";
/**
 * LmsShell — the course-player frame: a slim left icon rail, the center player
 * (children), and the right Course Content panel. The panel collapses on
 * desktop ("Hide Menu") and becomes a drawer on tablet/mobile.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleHelp, Home, PanelRightOpen, User, X } from "lucide-react";
import { useContent } from "@/lib/content-context";
import { useCourse } from "@/lib/progress";
import { buildPath } from "@/lib/path";
import { SoundToggle, UiSounds } from "./UiSounds";
import { CourseContentPanel } from "./CourseContentPanel";
import { CourseAssistant } from "./CourseAssistant";

export function LmsShell({ children, active }: { children: React.ReactNode; active: { key: string; screen?: number } }) {
  const content = useContent();
  const { token, track, progress } = useCourse();
  const base = `/t/${token}`;
  // The very first step of the course — where the logo and Home icon jump to,
  // so they always return the learner to the beginning. The bare /t/<token>
  // entry instead resumes to the furthest unfinished step. For a lesson we add
  // ?s=0 so it opens on screen 1 even when the learner is already in that lesson
  // (the player only changes screen when the URL carries ?s=).
  const firstStep = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow).steps[0];
  const firstHref = firstStep ? (firstStep.kind === "lesson" ? `${firstStep.href}?s=0` : firstStep.href) : base;
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);

  // Opening any course page counts as "started" (the server ignores repeats).
  useEffect(() => { track("link_clicked"); }, [track]);
  // Lock body scroll while the mobile drawer is open
  useEffect(() => {
    if (!drawer) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [drawer]);

  const panel = <CourseContentPanel activeKey={active.key} activeScreen={active.screen ?? -1} onClose={() => { setPanelOpen(false); setDrawer(false); }} />;
  const initial = (content.org.companyName.trim()[0] ?? "S").toUpperCase();

  return (
    <div className="learn min-h-screen bg-canvas text-ink">
      <UiSounds />
      <div className="flex min-h-screen">
        {/* Icon rail */}
        <nav aria-label="Course navigation" className="sticky top-0 hidden h-screen w-14 shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-3 md:flex">
          <Link href={firstHref} aria-label="Back to the start" title="Back to the start" className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-brand text-[15px] font-bold text-white">{initial}</Link>
          <RailIcon href={firstHref} label="Back to the start (first page)" Icon={Home} />
          <RailIcon label="Show or hide course content" Icon={PanelRightOpen} onClick={() => { setPanelOpen((o) => !o); setDrawer((d) => !d); }} />
          <RailIcon label="Ask the Learning Assistant" Icon={CircleHelp} onClick={() => window.dispatchEvent(new Event("pa:open-assistant"))} />
          <div className="mt-auto flex flex-col items-center gap-2">
            <SoundToggle />
            <span className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink-muted" title="You"><User size={16} aria-hidden /></span>
          </div>
        </nav>

        {/* Center */}
        <main id="main" className="min-w-0 flex-1">{children}</main>

        {/* Right panel (desktop) */}
        {panelOpen && (
          <aside aria-label="Course content" className="hidden w-[340px] shrink-0 border-l border-line bg-surface lg:block">
            <div className="sticky top-0 h-screen overflow-hidden">{panel}</div>
          </aside>
        )}
      </div>

      {/* Reopen (desktop, panel hidden) */}
      {!panelOpen && (
        <button type="button" onClick={() => setPanelOpen(true)} className="btn-cta fixed right-5 top-5 z-30 hidden lg:inline-flex">
          <PanelRightOpen size={16} aria-hidden /> Course content
        </button>
      )}

      {/* Floating button (tablet/mobile) */}
      <button type="button" onClick={() => setDrawer(true)} className="btn-cta fixed bottom-5 right-5 z-30 shadow-lg lg:hidden">
        <PanelRightOpen size={16} aria-hidden /> Course content
      </button>

      {/* Drawer (tablet/mobile) */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Course content">
          <div className="absolute inset-0 bg-black/30" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-surface shadow-xl">
            <button type="button" onClick={() => setDrawer(false)} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-md text-ink-muted hover:bg-canvas"><X size={16} aria-hidden /></button>
            {panel}
          </aside>
        </div>
      )}

      <CourseAssistant />
    </div>
  );
}

function RailIcon({ Icon, label, href, onClick }: { Icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>; label: string; href?: string; onClick?: () => void }) {
  const cls = "grid h-10 w-10 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink";
  const inner = <Icon size={18} aria-hidden />;
  return href ? <Link href={href} title={label} aria-label={label} className={cls}>{inner}</Link> : <button type="button" title={label} aria-label={label} onClick={onClick} className={cls}>{inner}</button>;
}
