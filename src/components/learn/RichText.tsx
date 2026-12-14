/**
 * Tiny, safe inline formatter for learner-facing text.
 * Supports a small Markdown-ish set the editor toolbar inserts:
 *   **bold**   *italic*   __underline__   [label](https://url)
 * Everything else is rendered as plain text (no HTML is ever injected), so it
 * is safe to run on admin-authored content.
 */
import React from "react";

type Token = { t: "text" | "b" | "i" | "u"; v: string } | { t: "a"; v: string; href: string };

/** Parse one line into inline tokens. Order: links, then bold, underline, italic. */
function parseInline(input: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  // Links first so their label can still be styled by later passes.
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const pushStyled = (text: string, key: string) => out.push(...styleInline(text, key));
  while ((m = linkRe.exec(input))) {
    if (m.index > last) pushStyled(input.slice(last, m.index), `t${last}`);
    out.push(
      <a key={`a${m.index}`} href={m[2]} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-ink underline underline-offset-2 hover:opacity-80">
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < input.length) pushStyled(input.slice(last), `t${last}`);
  return out;
}

/** Apply bold / underline / italic to a plain run (no links inside). */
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

/** Render `value` with inline formatting; newlines become line breaks. */
export function RichText({ value, className }: { value: string; className?: string }) {
  const lines = (value ?? "").split("\n");
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {i > 0 && <br />}
          {parseInline(line)}
        </React.Fragment>
      ))}
    </span>
  );
}
