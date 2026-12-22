"use client";
/**
 * Two-column app frame used by the course AND the admin console:
 *   left  = 240px white sidebar (all navigation), fixed on desktop, a
 *           slide-in drawer on mobile;
 *   right = 48px sticky top bar + the page content.
 * The `.compact` class turns on the density rules in globals.css
 * (Inter 13px, small controls, flat cards).
 */
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X } from "lucide-react";

function useIsDesktop() {
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

export function AppShell({ sidebar, topbar, footer, className, children }: {
  sidebar: React.ReactNode;
  topbar: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const desktop = useIsDesktop();
  const pathname = usePathname();
  const search = useSearchParams();

  // Close the mobile drawer whenever the user navigates
  useEffect(() => setOpen(false), [pathname, search]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const hidden = !desktop && !open;
  return (
    <div className={`compact min-h-screen lg:pl-60 ${className ?? ""}`}>
      <aside
        id="app-sidebar"
        aria-label="Sidebar"
        inert={hidden || undefined}
        className={`no-print app-glass chrome-fade fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-surface transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] lg:translate-x-0 ${
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {!desktop && (
          <button onClick={() => setOpen(false)} className="absolute right-2 top-2.5 rounded-md p-1.5 text-ink-muted hover:bg-canvas hover:text-ink" aria-label="Close menu">
            <X size={16} />
          </button>
        )}
        {sidebar}
      </aside>
      {open && !desktop && <div aria-hidden className="animate-fade fixed inset-0 z-30 bg-black/30" onClick={() => setOpen(false)} />}

      <div className="flex min-h-screen flex-col">
        <header className="no-print app-glass sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="-ml-1 rounded-md p-1.5 text-ink hover:bg-canvas lg:hidden"
            aria-label="Open menu"
            aria-controls="app-sidebar"
            aria-expanded={open}
          >
            <Menu size={18} />
          </button>
          {topbar}
        </header>
        <main id="main" className="flex-1 overflow-x-clip px-4 py-5 sm:px-6">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
        {footer}
      </div>
    </div>
  );
}
