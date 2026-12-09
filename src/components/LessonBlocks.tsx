import type { Block } from "@/lib/content";

/** Renders structured lesson content from src/lib/content.ts */
export function LessonBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-3 text-[13.5px] leading-relaxed">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <p key={i}>{b.text}</p>;
          case "h":
            return <h3 key={i} className="pt-1 text-[14px] font-semibold">{b.text}</h3>;
          case "list":
            return (
              <ul key={i} className="space-y-1.5">
                {b.items.map((it, n) => (
                  <li key={n} className="flex gap-2">
                    <span aria-hidden className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-ink-muted" />
                    {it}
                  </li>
                ))}
              </ul>
            );
          case "steps":
            return (
              <ol key={i} className="grid gap-2 sm:grid-cols-2">
                {b.items.map((s, n) => (
                  <li key={n} className="rounded-lg border border-line bg-canvas px-3 py-2.5 transition-colors hover:border-ink/20 hover:bg-surface">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-ink text-[10.5px] text-white">{n + 1}</span>
                      {s.title}
                    </div>
                    <p className="mt-1 text-[12.5px] text-ink-muted">{s.text}</p>
                  </li>
                ))}
              </ol>
            );
          case "callout":
            return (
              <div key={i} role="note" className={`rounded-lg border px-3 py-2.5 ${b.tone === "tip" ? "border-brand/20 bg-brand-soft" : "border-wrong/25 bg-wrong-soft"}`}>
                <p className="text-[13px] font-semibold">{b.title}</p>
                <p className="mt-0.5 text-[12.5px]">{b.text}</p>
              </div>
            );
        }
      })}
    </div>
  );
}
