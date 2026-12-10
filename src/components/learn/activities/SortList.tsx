"use client";
/**
 * SortList — put items in the right order.
 * Drag a row by its handle (mouse or touch), or use the ↑ / ↓ buttons
 * (keyboard friendly). "Check order" marks rows in the right place green and
 * the rest amber; after two tries a hint puts one item in place (the learner
 * still has to finish the order and check it).
 */
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, GripVertical } from "lucide-react";
import { shuffle, type Block } from "@/lib/content";
import { ActivityHeader, Feedback, type BlockProps } from "../Feedback";

export function SortList({ block, onDone }: BlockProps<Extract<Block, { type: "sort" }>>) {
  const n = block.items.length;
  const start = useMemo(() => {
    let o = shuffle(block.items.map((_, i) => i));
    // never start already solved
    if (n > 1 && o.every((v, i) => v === i)) o = [...o.slice(1), o[0]];
    return o;
  }, [block.items, n]);
  const [order, setOrder] = useState<number[]>(start);
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const [solved, setSolved] = useState(false);
  const [dragging, setDraggingState] = useState<number | null>(null);
  const dragRef = useRef<number | null>(null); // read synchronously by pointer handlers
  const setDragging = (v: number | null) => {
    dragRef.current = v;
    setDraggingState(v);
  };
  const listRef = useRef<HTMLOListElement>(null);

  const move = (from: number, to: number) => {
    if (solved || to < 0 || to >= n || from === to) return;
    setOrder((o) => {
      const next = [...o];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setChecked(false);
  };

  // ---- pointer drag: the row follows the pointer across row midpoints ----
  const onPointerDown = (e: React.PointerEvent, index: number) => {
    if (solved) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(index);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const from = dragRef.current;
    if (from === null || !listRef.current) return;
    const rows = [...listRef.current.children] as HTMLElement[];
    let target = from;
    rows.forEach((row, i) => {
      const r = row.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && e.clientY < mid) target = Math.min(target, i);
      if (i > from && e.clientY > mid) target = Math.max(target, i);
    });
    if (target !== from) {
      move(from, target);
      setDragging(target);
    }
  };
  const endDrag = () => setDragging(null);

  const correctCount = order.filter((v, i) => v === i).length;

  const check = () => {
    setChecked(true);
    setTries((t) => t + 1);
    if (correctCount === n) {
      setSolved(true);
      onDone();
    }
  };
  /** Hint: move the first misplaced item into its correct spot. */
  const hint = () => {
    const at = order.findIndex((v, i) => v !== i);
    if (at >= 0) move(order.indexOf(at), at);
  };

  return (
    <div>
      <ActivityHeader kind="Put in order" prompt={block.prompt} />
      <p className="mt-2 text-[14px] text-ink-muted">Drag the handles, or use the arrows.</p>

      <p className="mt-6 text-[12px] font-medium text-ink-muted">↑ {block.topLabel}</p>
      <ol ref={listRef} className={`mt-2 space-y-2 ${dragging !== null ? "select-none" : ""}`} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
        {order.map((item, i) => {
          const right = checked && item === i;
          const wrong = checked && item !== i;
          return (
            <li
              key={item}
              className={`flex items-center gap-2 rounded-xl border py-2 pl-1.5 pr-2 transition-[border-color,background-color,box-shadow] ${
                dragging === i ? "border-brand/50 bg-surface shadow-lg shadow-black/5" : right ? "border-correct/30 bg-correct-soft" : wrong ? "border-wrong/40 bg-wrong-soft" : "border-line bg-surface"
              }`}
            >
              <span
                onPointerDown={(e) => onPointerDown(e, i)}
                aria-hidden
                className={`grid h-10 w-8 shrink-0 touch-none select-none place-items-center rounded-lg text-ink-muted ${solved ? "opacity-30" : "cursor-grab hover:bg-canvas active:cursor-grabbing"}`}
              >
                <GripVertical size={18} />
              </span>
              <span className="w-5 shrink-0 text-[13px] font-semibold tabular-nums text-ink-muted">{i + 1}</span>
              <span className="flex-1 py-1 text-[14.5px] leading-snug">{block.items[item]}</span>
              {right && <Check size={18} aria-label="In the right place" className="shrink-0 text-correct" strokeWidth={2.5} />}
              {!solved && (
                <span className="flex shrink-0 flex-col">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="grid h-7 w-8 place-items-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-25" aria-label={`Move "${block.items[item]}" up`}>
                    <ArrowUp size={15} />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === n - 1} className="grid h-7 w-8 place-items-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-25" aria-label={`Move "${block.items[item]}" down`}>
                    <ArrowDown size={15} />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[12px] font-medium text-ink-muted">↓ {block.bottomLabel}</p>

      <div className="mt-5 space-y-3">
        {solved ? (
          <Feedback tone="right" title={tries <= 1 && correctCount === n ? "Perfect order!" : "That's the right order."}>{block.explain}</Feedback>
        ) : checked ? (
          <Feedback tone="wrong" title={`${correctCount} of ${n} in the right place`}>Move the amber ones and check again.</Feedback>
        ) : null}
        {!solved && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-quiet" onClick={check}>Check order</button>
            {tries >= 2 && <button type="button" className="btn-quiet border-transparent text-ink-muted" onClick={hint}>Give me a hint</button>}
          </div>
        )}
      </div>
    </div>
  );
}
