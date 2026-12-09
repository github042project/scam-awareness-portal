import type { Block } from "@/lib/content";

/** Renders structured lesson content from src/lib/content.ts */
export function LessonBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="stagger space-y-4 text-[15px] leading-relaxed">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <p key={i}>{b.text}</p>;
          case "h":
            return <h3 key={i} className="pt-2 text-lg font-semibold">{b.text}</h3>;
          case "list":
            return (
              <ul key={i} className="space-y-2">
                {b.items.map((it, n) => (
                  <li key={n} className="flex gap-2">
                    <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    {it}
                  </li>
                ))}
              </ul>
            );
          case "steps":
            return (
              <ol key={i} className="grid gap-3 sm:grid-cols-2">
                {b.items.map((s, n) => (
                  <li key={n} className="card-hover rounded-xl border border-line bg-canvas p-4">
                    <div className="flex items-center gap-2 font-semibold">
                      <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-brand text-xs text-white">{n + 1}</span>
                      {s.title}
                    </div>
                    <p className="mt-1.5 text-sm text-ink-muted">{s.text}</p>
                  </li>
                ))}
              </ol>
            );
          case "callout":
            return (
              <div key={i} role="note" className={`rounded-xl border-l-4 p-4 ${b.tone === "tip" ? "border-brand bg-brand-soft" : "border-wrong bg-wrong-soft"}`}>
                <p className="font-semibold">{b.tone === "tip" ? "💡 " : "⚠️ "}{b.title}</p>
                <p className="mt-1 text-sm">{b.text}</p>
              </div>
            );
        }
      })}
    </div>
  );
}
