"use client";
/**
 * LmsShell — the course-player frame: a slim left icon rail, the center player
 * (children), and the right Course Content panel. The panel collapses on
 * desktop ("Hide Menu") and becomes a drawer on tablet/mobile.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleHelp, Home, Lock, PanelRightOpen, RotateCcw, User, X } from "lucide-react";
import { useContent } from "@/lib/content-context";
import { useCourse } from "@/lib/progress";
import { buildPath } from "@/lib/path";
import { signOut } from "@/app/sign-in-actions";
import { SoundToggle, UiSounds } from "./UiSounds";
import { CourseContentPanel } from "./CourseContentPanel";
import { CourseAssistant } from "./CourseAssistant";
import { LearnBackground } from "./LearnBackground";

export function LmsShell({ children, active }: { children: React.ReactNode; active: { key: string; screen?: number } }) {
  const content = useContent();
  const { token, track, progress } = useCourse();
  const base = `/t/${token}`;
  // The very first step of the course — where the logo and Home icon jump to,
  // so they always return the learner to the beginning. The bare /t/<token>
  // entry instead resumes to the furthest unfinished step. For a lesson we add
  // ?s=0 so it opens on screen 1 even when the learner is already in that lesson
  // (the player only changes screen when the URL carries ?s=).
  const stepHref = (s: { kind: string; href: string }) => (s.kind === "lesson" ? `${s.href}?s=0` : s.href);
  const path = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow);
  const firstStep = path.steps[0];
  const firstHref = firstStep ? stepHref(firstStep) : base;
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<null | "logo" | "home">(null);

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
      <LearnBackground />
      <UiSounds />
      <div className="flex min-h-screen">
        {/* Icon rail */}
        <nav aria-label="Course navigation" className="glass chrome-fade sticky top-0 z-30 hidden h-screen w-14 shrink-0 flex-col items-center gap-1 border-r border-line py-3 md:flex">
          {/* Logo → small menu */}
          <div className="relative mb-2">
            <button type="button" aria-haspopup="menu" aria-expanded={menu === "logo"} aria-label="Course menu" title="Course menu" onClick={() => setMenu((m) => (m === "logo" ? null : "logo"))} className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[15px] font-bold text-white">{initial}</button>
            {menu === "logo" && (
              <Flyout onClose={() => setMenu(null)}>
                <p className="px-2 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{content.org.companyName}</p>
                <p className="px-2 pb-2 text-[12.5px] font-semibold text-ink">{content.home.title}</p>
                <div className="my-1 h-px bg-line" />
                <Link href={firstHref} onClick={() => setMenu(null)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-medium hover:bg-canvas"><RotateCcw size={14} aria-hidden /> Back to the start</Link>
                <button type="button" onClick={() => { setMenu(null); setPanelOpen(true); setDrawer(true); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] font-medium hover:bg-canvas"><PanelRightOpen size={14} aria-hidden /> Course content</button>
                <div className="my-1 h-px bg-line" />
                <form action={signOut}>
                  <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] font-medium text-ink-muted hover:bg-canvas hover:text-ink">Sign out</button>
                </form>
              </Flyout>
            )}
          </div>

          {/* Home → course outline */}
          <div className="relative">
            <button type="button" aria-haspopup="menu" aria-expanded={menu === "home"} aria-label="Course outline" title="Course outline" onClick={() => setMenu((m) => (m === "home" ? null : "home"))} className={`grid h-10 w-10 place-items-center rounded-lg transition-colors ${menu === "home" ? "bg-canvas text-ink" : "text-ink-muted hover:bg-canvas hover:text-ink"}`}><Home size={18} aria-hidden /></button>
            {menu === "home" && (
              <Flyout onClose={() => setMenu(null)} wide>
                <p className="px-2 pb-1.5 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Course outline</p>
                <ul className="space-y-0.5">
                  {path.steps.map((s) => {
                    const current = s.key === active.key;
                    const locked = s.status === "locked";
                    const row = (
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md text-[11px] font-semibold tabular-nums ${current ? "bg-brand text-white" : s.status === "done" ? "bg-correct-soft text-correct" : "bg-ink/5 text-ink-muted"}`}>{locked ? <Lock size={11} aria-hidden /> : s.number}</span>
                        <span className="truncate text-[13px] font-medium">{s.title}</span>
                      </span>
                    );
                    return (
                      <li key={s.key}>
                        {locked ? (
                          <span className="flex cursor-not-allowed items-center gap-2 rounded-lg px-2 py-1.5 opacity-55" title="Finish the earlier steps first">{row}</span>
                        ) : (
                          <Link href={stepHref(s)} onClick={() => setMenu(null)} aria-current={current ? "step" : undefined} className={`block rounded-lg px-2 py-1.5 transition-colors ${current ? "bg-canvas ring-1 ring-line" : "hover:bg-canvas"}`}>{row}</Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Flyout>
            )}
          </div>

          <RailIcon label="Show or hide course content" Icon={PanelRightOpen} onClick={() => { setMenu(null); setPanelOpen((o) => !o); setDrawer((d) => !d); }} />
          <RailIcon label="Ask the Learning Assistant" Icon={CircleHelp} onClick={() => { setMenu(null); window.dispatchEvent(new Event("pa:open-assistant")); }} />
          <div className="mt-auto flex flex-col items-center gap-2">
            <SoundToggle />
            <span className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink-muted" title="You"><User size={16} aria-hidden /></span>
          </div>
        </nav>

        {/* Center */}
        <main id="main" className="min-w-0 flex-1">{children}</main>

        {/* Right panel (desktop) */}
        {panelOpen && (
          <aside aria-label="Course content" className="glass chrome-fade hidden w-[340px] shrink-0 border-l border-line lg:block">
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

/** A popover anchored to the right of a rail icon, with a click-away backdrop. */
function Flyout({ children, onClose, wide }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <>
      <div className="fixed inset-0 z-40" aria-hidden onClick={onClose} />
      <div role="menu" className={`absolute left-full top-0 z-50 ml-2 rounded-xl border border-line bg-surface p-1.5 shadow-xl ${wide ? "w-72 max-h-[80vh] overflow-y-auto" : "w-56"}`}>
        {children}
      </div>
    </>
  );
}

function RailIcon({ Icon, label, href, onClick }: { Icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>; label: string; href?: string; onClick?: () => void }) {
  const cls = "grid h-10 w-10 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink";
  const inner = <Icon size={18} aria-hidden />;
  return href ? <Link href={href} title={label} aria-label={label} className={cls}>{inner}</Link> : <button type="button" title={label} aria-label={label} onClick={onClick} className={cls}>{inner}</button>;
}
