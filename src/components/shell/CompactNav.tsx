"use client";
/**
 * Compact sidebar navigation, shared by the course and the admin console.
 * ---------------------------------------------------------------------------
 * 32px rows, 15px line icons (1.75 stroke), neutral gray active row with a
 * 2px brand accent on the left. Optional
 * second line (`meta`), lock and done states for the course steps. Sub-items
 * (lessons, games, editor sections) are a dotted list that opens under the
 * active parent.
 */
import Link from "next/link";
import { ArrowUpRight, Check, Lock, type LucideIcon } from "lucide-react";

export type CompactSubItem = { key: string; label: string; href: string; active?: boolean; done?: boolean };
export type CompactNavItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  meta?: string;
  active?: boolean;
  done?: boolean;
  locked?: boolean;
  lockedHint?: string;
  external?: boolean;
  children?: CompactSubItem[];
};

export function CompactNav({ items, label }: { items: CompactNavItem[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const { key, label: text, href, icon: Icon, meta, active, done, locked, lockedHint, external, children } = item;
          const cls = `relative flex items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors ${meta ? "py-1.5" : "h-8"} ${
            active
              ? "bg-canvas font-semibold text-ink before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-brand"
              : locked
                ? "cursor-not-allowed text-ink-muted/70"
                : "font-medium text-ink/80 hover:bg-canvas hover:text-ink"
          }`;
          const row = (
            <>
              <Icon size={15} strokeWidth={1.75} aria-hidden className={`shrink-0 ${active ? "text-ink" : "text-ink-muted"}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-tight">{text}</span>
                {meta && <span className="block truncate text-[11px] font-normal leading-tight text-ink-muted">{meta}</span>}
              </span>
              {locked ? (
                <Lock size={12} className="shrink-0 text-ink-muted" aria-hidden />
              ) : done ? (
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-correct text-white" aria-hidden>
                  <Check size={10} strokeWidth={3} />
                </span>
              ) : external ? (
                <ArrowUpRight size={13} className="shrink-0 text-ink-muted" aria-hidden />
              ) : null}
              <span className="sr-only">{locked ? " (locked)" : done ? " (completed)" : external ? " (opens in a new tab)" : ""}</span>
            </>
          );
          return (
            <li key={key}>
              {locked ? (
                <span className={cls} aria-disabled="true" title={lockedHint}>{row}</span>
              ) : (
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                  className={cls}
                >
                  {row}
                </Link>
              )}

              {children && (
                <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${active ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <ul className="overflow-hidden" inert={!active || undefined}>
                    <li className="h-1" aria-hidden />
                    {children.map((c) => (
                      <li key={c.key}>
                        <Link
                          href={c.href}
                          scroll={false}
                          aria-current={c.active ? "true" : undefined}
                          className={`flex h-7 items-center gap-2.5 rounded-md pl-[18px] pr-2 text-[12.5px] transition-colors ${
                            c.active ? "font-semibold text-ink" : "text-ink-muted hover:bg-canvas hover:text-ink"
                          }`}
                        >
                          <span aria-hidden className={`h-1 w-1 shrink-0 rounded-full ${c.active ? "bg-ink" : "bg-ink-muted/40"}`} />
                          <span className="min-w-0 flex-1 truncate">{c.label}</span>
                          {c.done && <Check size={12} className="shrink-0 text-correct" aria-label="completed" />}
                        </Link>
                      </li>
                    ))}
                    <li className="h-1.5" aria-hidden />
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
