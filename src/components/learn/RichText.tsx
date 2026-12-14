/**
 * Tiny, safe formatter for learner-facing text. The admin toolbar inserts a
 * small Markdown-ish set; this renders it. No HTML is ever injected, so it is
 * safe on admin-authored content.
 *
 * Inline:  **bold**   *italic*   __underline__   [label](https://url)
 * Lines:   # heading   > quote   - bullet item   1. numbered item
 */
import React from "react";

/* ----------------------------------------------------------------- inline */
function styleInline(text: string, keyBase: string): React.ReactNode[] {
  const re = /(\*\*([^*]+)\*\*)|(__([^_]+)__)|(\*([^*]+)\*)/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const key = `${keyBase}-${n++}`;
    if (m[2] != null) nodes.push(<strong key={key}>{m[2]}</strong>);
    else if (m[4] != null) nodes.push(<u key={key}>{m[4]}</u>);
    else if (m[6] != null) nodes.push(<em key={key}>{m[6]}</em>);
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function parseInline(input: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(input))) {
    if (m.index > last) out.push(...styleInline(input.slice(last, m.index), `${keyBase}t${last}`));
    out.push(
      <a key={`${keyBase}a${m.index}`} href={m[2]} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-ink underline underline-offset-2 hover:opacity-80">
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < input.length) out.push(...styleInline(input.slice(last), `${keyBase}t${last}`));
  return out;
}

/* ------------------------------------------------------------- line blocks */
type Block =
  | { t: "h"; line: string }
  | { t: "quote"; lines: string[] }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "p"; lines: string[] };

function groupBlocks(value: string): Block[] {
  const lines = (value ?? "").split("\n");
  const blocks: Block[] = [];
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^#\s+/.test(line)) blocks.push({ t: "h", line: line.replace(/^#\s+/, "") });
    else if (/^>\s?/.test(line)) {
      const text = line.replace(/^>\s?/, "");
      const prev = blocks[blocks.length - 1];
      if (prev?.t === "quote") prev.lines.push(text);
      else blocks.push({ t: "quote", lines: [text] });
    } else if (/^[-*]\s+/.test(line)) {
      const text = line.replace(/^[-*]\s+/, "");
      const prev = blocks[blocks.length - 1];
      if (prev?.t === "ul") prev.items.push(text);
      else blocks.push({ t: "ul", items: [text] });
    } else if (/^\d+\.\s+/.test(line)) {
      const text = line.replace(/^\d+\.\s+/, "");
      const prev = blocks[blocks.length - 1];
      if (prev?.t === "ol") prev.items.push(text);
      else blocks.push({ t: "ol", items: [text] });
    } else {
      const prev = blocks[blocks.length - 1];
      if (prev?.t === "p") prev.lines.push(line);
      else blocks.push({ t: "p", lines: [line] });
    }
  }
  return blocks;
}

export function RichText({ value, className }: { value: string; className?: string }) {
  const blocks = groupBlocks(value);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        if (b.t === "h") return <p key={i} className="mt-2 text-[15px] font-semibold text-ink first:mt-0">{parseInline(b.line, `h${i}`)}</p>;
        if (b.t === "quote")
          return (
            <blockquote key={i} className="mt-2 border-l-2 border-line pl-3 italic text-ink-muted first:mt-0">
              {b.lines.map((l, j) => (
                <React.Fragment key={j}>{j > 0 && <br />}{parseInline(l, `q${i}-${j}`)}</React.Fragment>
              ))}
            </blockquote>
          );
        if (b.t === "ul")
          return (
            <ul key={i} className="mt-1.5 list-disc space-y-0.5 pl-5 first:mt-0">
              {b.items.map((it, j) => <li key={j}>{parseInline(it, `u${i}-${j}`)}</li>)}
            </ul>
          );
        if (b.t === "ol")
          return (
            <ol key={i} className="mt-1.5 list-decimal space-y-0.5 pl-5 first:mt-0">
              {b.items.map((it, j) => <li key={j}>{parseInline(it, `o${i}-${j}`)}</li>)}
            </ol>
          );
        if (b.lines.every((l) => l === "")) return null;
        return (
          <p key={i} className="mt-1.5 first:mt-0">
            {b.lines.map((l, j) => (
              <React.Fragment key={j}>{j > 0 && <br />}{parseInline(l, `p${i}-${j}`)}</React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
