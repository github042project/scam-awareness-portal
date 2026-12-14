"use client";
/** Micro-read: 2–4 short cards. Counts as done as soon as it's shown. */
import { useEffect } from "react";
import type { Block } from "@/lib/content";
import { ActivityHeader, type BlockProps } from "../Feedback";
import { RichText } from "../RichText";

export function ReadCards({ block, onDone }: BlockProps<Extract<Block, { type: "cards" }>>) {
  useEffect(onDone, [onDone]);
  return (
    <div>
      <ActivityHeader kind="Read" prompt={block.title} />
      <ol className="stagger mt-6 space-y-3">
        {block.cards.map((c, i) => (
          <li key={i} className="panel flex gap-4 px-5 py-4">
            <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink/[.05] text-[13px] font-semibold text-ink">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{c.title}</p>
              <p className="mt-0.5 text-ink-muted"><RichText value={c.text} /></p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
