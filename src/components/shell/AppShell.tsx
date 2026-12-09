"use client";
/**
 * Two-column app frame used by the course AND the admin area:
 *   left  = dark sidebar (all navigation), fixed on desktop, a slide-in
 *           drawer on mobile;
 *   right = sticky top bar + the page content.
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

export function AppShell({ sidebar, topbar, footer, children }: {
  sidebar: React.ReactNode;
  topbar: React.ReactNode;
  footer?: React.ReactNode;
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
    <div className="min-h-screen lg:pl-72">
      <aside
        id="app-sidebar"
        aria-label="Sidebar"
        inert={hidden || undefined}
        className={`sidebar no-print fixed inset-y-0 left-0 z-40 flex w-72 flex-col transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] lg:translate-x-0 ${
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {!desktop && (
          <button onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Close menu">
            <X size={20} />
          </button>
        )}
        {sidebar}
      </aside>
      {open && !desktop && <div aria-hidden className="animate-fade fixed inset-0 z-30 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />}

      <div className="flex min-h-screen flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/80 px-4 backdrop-blur-md sm:px-8">
          <button
            onClick={() => setOpen(true)}
            className="-ml-1 rounded-lg p-2 text-ink hover:bg-canvas lg:hidden"
            aria-label="Open menu"
            aria-controls="app-sidebar"
            aria-expanded={open}
          >
            <Menu size={22} />
          </button>
          {topbar}
        </header>
        <main id="main" className="flex-1 overflow-x-clip px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
        {footer}
      </div>
    </div>
  );
}
