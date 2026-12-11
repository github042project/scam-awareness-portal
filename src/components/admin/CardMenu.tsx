"use client";
/** The ⋮ menu on a reorderable card: move / duplicate / hide / delete. */
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, MoreVertical, Trash2 } from "lucide-react";

export type CardMenuProps = {
  canUp: boolean;
  canDown: boolean;
  hidden: boolean;
  canDelete: boolean;
  onUp: () => void;
  onDown: () => void;
  onDuplicate: () => void;
  onToggleHidden: () => void;
  onDelete: () => void;
};

export function CardMenu(p: CardMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) { if (e.key === "Escape") setOpen(false); return; }
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const run = (fn: () => void) => () => { setOpen(false); fn(); };
  const item = "flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[12.5px] hover:bg-canvas disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More actions"
        className="grid h-7 w-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
      >
        <MoreVertical size={15} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
          <button type="button" role="menuitem" className={item} disabled={!p.canUp} onClick={run(p.onUp)}><ArrowUp size={14} aria-hidden /> Move up</button>
          <button type="button" role="menuitem" className={item} disabled={!p.canDown} onClick={run(p.onDown)}><ArrowDown size={14} aria-hidden /> Move down</button>
          <button type="button" role="menuitem" className={item} onClick={run(p.onDuplicate)}><Copy size={14} aria-hidden /> Duplicate</button>
          <button type="button" role="menuitem" className={item} onClick={run(p.onToggleHidden)}>
            {p.hidden ? <><Eye size={14} aria-hidden /> Show to trainees</> : <><EyeOff size={14} aria-hidden /> Hide from trainees</>}
          </button>
          <div className="my-1 h-px bg-line" />
          <button type="button" role="menuitem" className={`${item} text-wrong hover:!bg-wrong-soft`} disabled={!p.canDelete} onClick={run(p.onDelete)}>
            <Trash2 size={14} aria-hidden /> Delete
          </button>
        </div>
      )}
    </div>
  );
}
