/** Gradient banner at the top of each page: eyebrow, title, intro, icon. */
import type { LucideIcon } from "lucide-react";

export function PageHeader({ eyebrow, title, intro, icon: Icon, aside }: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  icon?: LucideIcon;
  aside?: React.ReactNode;
}) {
  return (
    <header className="hero-banner relative overflow-hidden rounded-3xl p-6 text-white shadow-xl shadow-brand/20 sm:p-8">
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-black/10 blur-2xl" />
      <div className="relative flex flex-wrap items-center gap-5">
        {Icon && (
          <span className="hidden h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur sm:grid" aria-hidden>
            <Icon size={28} />
          </span>
        )}
        <div className="min-w-0 flex-1 basis-64">
          {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">{eyebrow}</p>}
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>
          {intro && <p className="mt-2 max-w-2xl text-[15px] text-white">{intro}</p>}
        </div>
        {aside && <div className="relative">{aside}</div>}
      </div>
    </header>
  );
}
