"use client";
/**
 * Vertical navigation with a highlight that SLIDES to the active item.
 * Items can have sub-items, which expand (animated) when the item is active.
 */
import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Lock, type LucideIcon } from "lucide-react";

export type SubItem = { key: string; label: string; href: string; active?: boolean; done?: boolean };
export type NavItem = {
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
  children?: SubItem[];
};

export function SideNav({ items, label }: { items: NavItem[]; label: string }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
  const activeKey = items.find((i) => i.active)?.key;

  // Measure the active row; a ResizeObserver keeps the pill aligned while
  // sub-menus animate open/closed.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>(`[data-row="${activeKey}"]`);
      setPill(el ? { top: el.offsetTop, height: el.offsetHeight } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [activeKey]);

  return (
    <nav aria-label={label} className="relative">
      <ul ref={listRef} className="relative space-y-1">
        {pill && (
          <li
            aria-hidden
            className="pointer-events-none absolute inset-x-0 rounded-xl bg-white/10 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
            style={{ top: pill.top, height: pill.height }}
          >
            <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand" />
          </li>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const row = (
            <>
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors ${
                  item.active ? "bg-brand text-white shadow-lg shadow-brand/30" : "bg-white/5 text-white/70 group-hover:text-white"
                }`}
              >
                <Icon size={18} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{item.label}</span>
                {item.meta && <span className="block truncate text-xs text-white/60">{item.meta}</span>}
              </span>
              {item.locked ? (
                <Lock size={15} className="text-white/50" aria-hidden />
              ) : item.done ? (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-correct text-white" aria-hidden>
                  <Check size={12} strokeWidth={3} />
                </span>
              ) : null}
            </>
          );
          const cls = `group relative flex items-center gap-3 rounded-xl px-2 py-2 transition-colors ${
            item.active ? "text-white" : item.locked ? "cursor-not-allowed text-white/50" : "text-white/80 hover:bg-white/5 hover:text-white"
          }`;
          const sr = item.locked ? " (locked)" : item.done ? " (completed)" : "";
          return (
            <li key={item.key}>
              <div data-row={item.key}>
                {item.locked ? (
                  <span className={cls} aria-disabled="true" title={item.lockedHint}>
                    {row}
                    <span className="sr-only">{sr}</span>
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className={cls}
                    aria-current={item.active ? "page" : undefined}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                  >
                    {row}
                    <span className="sr-only">{sr}</span>
                  </Link>
                )}
                {item.children && (
                  <div className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${item.active ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <ul className="overflow-hidden" inert={!item.active || undefined}>
                      <li className="h-1" aria-hidden />
                      {item.children.map((c) => (
                        <li key={c.key}>
                          <Link
                            href={c.href}
                            scroll={false}
                            aria-current={c.active ? "true" : undefined}
                            className={`ml-[26px] flex items-center gap-2.5 border-l-2 py-1.5 pl-4 pr-2 text-[13px] transition-colors ${
                              c.active ? "border-brand font-semibold text-white" : "border-white/10 text-white/65 hover:border-white/40 hover:text-white"
                            }`}
                          >
                            <span className="min-w-0 flex-1 truncate">{c.label}</span>
                            {c.done && <Check size={14} className="shrink-0 text-correct-soft" aria-label="completed" />}
                          </Link>
                        </li>
                      ))}
                      <li className="h-2" aria-hidden />
                    </ul>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
