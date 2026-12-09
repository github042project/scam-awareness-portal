/**
 * Page header for course steps and admin pages: small eyebrow (with an
 * optional 13px icon), 20px title, one-line description, and actions or a
 * status on the right. Flat — no banner — so content starts high on the page.
 */
import type { LucideIcon } from "lucide-react";

export function PageHeader({ eyebrow, title, intro, icon: Icon, aside }: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  icon?: LucideIcon;
  aside?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-72">
        {eyebrow && (
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            {Icon && <Icon size={13} aria-hidden />} {eyebrow}
          </p>
        )}
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight">{title}</h1>
        {intro && <p className="mt-1 max-w-3xl text-[13px] text-ink-muted">{intro}</p>}
      </div>
      {aside && <div className="flex flex-wrap items-center gap-2">{aside}</div>}
    </header>
  );
}
