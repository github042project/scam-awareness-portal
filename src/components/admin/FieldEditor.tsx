"use client";
/**
 * Renders an editing form for any part of the course content, driven by the
 * schema in src/lib/content-schema.ts. Supports text, numbers, toggles,
 * choices, nested groups, reorderable lists, keyed maps (red flags) and
 * "union" blocks (lesson content blocks).
 */
import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Bold, ChevronDown, EyeOff, Heading, ImageIcon, Italic, Link2, List, ListOrdered, Plus, Quote, Trash2, Underline, Upload, Video } from "lucide-react";
import { sanitize, type Node } from "@/lib/content-schema";
import { SortableItem, SortableList } from "./SortableList";
import { CardMenu } from "./CardMenu";
import { UndoToast } from "./UndoToast";

/* eslint-disable @typescript-eslint/no-explicit-any */

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

/** Deep-clone a card, giving it a fresh id so slugs/question-ids stay unique. */
function duplicateItem<T>(item: T): T {
  const copy = structuredClone(item) as any;
  if (typeof copy?.slug === "string") copy.slug = uid("lesson");
  if (typeof copy?.id === "string") copy.id = uid("q");
  return copy;
}

type Props = { node: Node; value: any; onChange: (v: any) => void; label?: string };

export function FieldEditor({ node, value, onChange, label }: Props) {
  switch (node.t) {
    case "id":
      return null;
    case "text":
      return <TextField node={node} value={value ?? ""} onChange={onChange} />;
    case "number":
      return <NumberField node={node} value={value} onChange={onChange} />;
    case "bool":
      return <Toggle label={node.label} help={node.help} checked={Boolean(value)} onChange={onChange} />;
    case "choice":
      return (
        <div>
          <FieldLabel>{node.label}</FieldLabel>
          <div className="mt-1 inline-flex flex-wrap rounded-md border border-line bg-canvas p-0.5" role="radiogroup" aria-label={node.label}>
            {node.options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={value === o.value}
                onClick={() => onChange(o.value)}
                className={`h-7 rounded-[5px] px-2.5 text-[12px] font-medium transition-colors ${
                  value === o.value ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-muted hover:text-ink"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      );
    case "object":
      return <ObjectField node={node} value={value} onChange={onChange} label={label} />;
    case "list":
      return node.of.t === "text" ? (
        <TextList node={node} value={value ?? []} onChange={onChange} />
      ) : (
        <ListField node={node} value={value ?? []} onChange={onChange} />
      );
    case "map":
      return <MapField node={node} value={value ?? {}} onChange={onChange} />;
    case "union": {
      const tag = value?.[node.tag];
      const variant = node.variants[tag] ?? Object.values(node.variants)[0];
      return (
        <div className="space-y-3">
          <div>
            <FieldLabel>{node.tagLabel ?? "Type"}</FieldLabel>
            <select
              className="field mt-1 max-w-xs"
              value={tag}
              onChange={(e) => onChange(sanitize({ ...value, [node.tag]: e.target.value }, node))}
            >
              {Object.entries(node.variants).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          {renderFields(variant.fields, value, onChange, variant.custom)}
        </div>
      );
    }
  }
}

/* ---------------------------------------------------------------- basics */

function FieldLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-[12px] font-medium text-ink">
      {children}
    </label>
  );
}
function Help({ children, id }: { children?: React.ReactNode; id?: string }) {
  return children ? <p id={id} className="mt-1 text-[11.5px] text-ink-muted">{children}</p> : null;
}

function TextField({ node, value, onChange }: { node: Extract<Node, { t: "text" }>; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const ta = useRef<HTMLTextAreaElement>(null);
  const rows = Math.min(10, Math.max(2, Math.ceil(value.length / 80)));
  const rich = Boolean(node.rich && node.multiline);

  // Wrap the current selection with formatting markers, then reselect the inner text.
  const wrap = (before: string, after: string, placeholder = "text") => {
    const el = ta.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const inner = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + inner + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + before.length, start + before.length + inner.length);
    });
  };
  // Add a line-level marker (heading, quote, list) at the start of the current line.
  const prefixLine = (prefix: string) => {
    const el = ta.current;
    const pos = el?.selectionStart ?? value.length;
    const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
    const already = value.slice(lineStart).startsWith(prefix);
    const next = already ? value : value.slice(0, lineStart) + prefix + value.slice(lineStart);
    const shift = already ? 0 : prefix.length;
    onChange(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos + shift, pos + shift);
    });
  };

  return (
    <div>
      <FieldLabel htmlFor={id}>{node.label}</FieldLabel>
      {node.multiline ? (
        <div className="mt-1 overflow-hidden rounded-lg border border-line bg-surface focus-within:border-brand">
          {rich && (
            <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-canvas/50 px-1.5 py-1" role="toolbar" aria-label="Text formatting">
              <FmtBtn label="Bold" onClick={() => wrap("**", "**")}><Bold size={15} /></FmtBtn>
              <FmtBtn label="Italic" onClick={() => wrap("*", "*")}><Italic size={15} /></FmtBtn>
              <FmtBtn label="Underline" onClick={() => wrap("__", "__")}><Underline size={15} /></FmtBtn>
              <span className="mx-0.5 h-5 w-px bg-line" aria-hidden />
              <FmtBtn label="Heading" onClick={() => prefixLine("# ")}><Heading size={15} /></FmtBtn>
              <FmtBtn label="Quote" onClick={() => prefixLine("> ")}><Quote size={15} /></FmtBtn>
              <FmtBtn label="Bulleted list" onClick={() => prefixLine("- ")}><List size={15} /></FmtBtn>
              <FmtBtn label="Numbered list" onClick={() => prefixLine("1. ")}><ListOrdered size={15} /></FmtBtn>
              <span className="mx-0.5 h-5 w-px bg-line" aria-hidden />
              <FmtBtn label="Add link" onClick={() => wrap("[", "](https://)", "link text")}><Link2 size={15} /></FmtBtn>
              <span className="ml-auto hidden pr-1 text-[10.5px] text-ink-muted sm:inline">Select text, then format</span>
            </div>
          )}
          <textarea
            id={id}
            ref={ta}
            rows={rows}
            className="block w-full resize-y bg-transparent px-3 py-2 text-[13.5px] leading-relaxed outline-none"
            value={value}
            maxLength={node.max ?? 3000}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={node.help ? `${id}-h` : undefined}
          />
        </div>
      ) : (
        <input id={id} className="field mt-1" value={value} maxLength={node.max ?? 3000} onChange={(e) => onChange(e.target.value)} aria-describedby={node.help ? `${id}-h` : undefined} />
      )}
      <Help id={`${id}-h`}>{node.help}</Help>
      {node.upload && <MediaUpload kind={node.upload} value={value} onChange={onChange} />}
    </div>
  );
}

function FmtBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick} className="grid h-7 w-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink">
      {children}
    </button>
  );
}

function NumberField({ node, value, onChange }: { node: Extract<Node, { t: "number" }>; value: number; onChange: (v: number) => void }) {
  const id = useId();
  const shown = (Number(value) || 0) + (node.oneBased ? 1 : 0);
  return (
    <div>
      <FieldLabel htmlFor={id}>{node.label}</FieldLabel>
      <input
        id={id}
        type="number"
        min={node.min}
        max={node.max}
        className="field mt-1 w-28"
        value={shown}
        onChange={(e) => {
          const n = Math.min(node.max, Math.max(node.min, Number(e.target.value) || node.min));
          onChange(node.oneBased ? n - 1 : n);
        }}
      />
      <Help>{node.help}</Help>
    </div>
  );
}

function Toggle({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-2 text-[12.5px] font-medium">
        <span className={`relative h-4 w-7 rounded-full transition-colors ${checked ? "bg-brand" : "bg-ink-muted/30"}`}>
          <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${checked ? "left-[14px]" : "left-0.5"}`} />
        </span>
        {label}
      </button>
      <Help>{help}</Help>
    </div>
  );
}

/* ---------------------------------------------------------------- media */

/** Upload a video / image to the server (XHR so we can show progress). */
function MediaUpload({ kind, value, onChange }: { kind: "video" | "image"; value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = (file: File) => {
    setError(null);
    setPct(0);
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      setPct(null);
      let body: { url?: string; error?: string } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status === 200 && body.url) onChange(body.url);
      else setError(body.error ?? "Upload failed. Please try again.");
    };
    xhr.onerror = () => {
      setPct(null);
      setError("Upload failed — check your connection and try again.");
    };
    xhr.send(form);
  };

  const Icon = kind === "video" ? Video : ImageIcon;
  return (
    <div className="mt-2 rounded-lg border border-dashed border-line bg-canvas/60 p-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" className="btn-ghost" onClick={() => input.current?.click()} disabled={pct !== null}>
          <Upload aria-hidden /> {kind === "video" ? "Upload a video" : "Upload an image"}
        </button>
        {value && kind === "image" && (
          <button type="button" className="text-[12px] font-medium text-ink-muted underline-offset-4 hover:underline" onClick={() => onChange("")}>
            Remove image
          </button>
        )}
        <span className="text-[11.5px] text-ink-muted">{kind === "video" ? "MP4 or WebM, up to 500 MB" : "PNG, JPG or WebP, up to 8 MB"}</span>
        <input
          ref={input}
          type="file"
          hidden
          accept={kind === "video" ? "video/mp4,video/webm" : "image/png,image/jpeg,image/webp"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      {pct !== null && (
        <div className="mt-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-ink-muted">Uploading… {pct}%</p>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-wrong">{error}</p>}
      {value && (
        <div className="mt-3">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <Icon size={14} aria-hidden /> Preview
          </p>
          {kind === "video" ? (
            <video key={value} src={value} controls preload="metadata" className="aspect-video w-full max-w-sm rounded-md bg-black" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Cover image preview" className="max-h-40 rounded-lg border border-line" />
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- groups */

/**
 * Render the fields of an object / union variant. When the group is marked
 * `custom: "choice-options"`, the `options` array and its `answer` index are
 * drawn as one widget (tick the correct option, drag to reorder) and the bare
 * `answer` field is hidden.
 */
function renderFields(fields: Record<string, Node>, value: any, onChange: (v: any) => void, custom?: "choice-options") {
  return Object.entries(fields).map(([k, child]) => {
    if (custom === "choice-options") {
      if (k === "answer") return null;
      if (k === "options") {
        return (
          <ChoiceOptionsEditor
            key={k}
            node={child}
            options={value?.options ?? []}
            answer={value?.answer ?? 0}
            onChange={(options, answer) => onChange({ ...value, options, answer })}
          />
        );
      }
    }
    return <FieldEditor key={k} node={child} value={value?.[k]} onChange={(v) => onChange({ ...value, [k]: v })} />;
  });
}

/** Answer options with an inline "correct" radio; reordering keeps it correct. */
function ChoiceOptionsEditor({ node, options, answer, onChange }: { node: Node; options: string[]; answer: number; onChange: (options: string[], answer: number) => void }) {
  const list = node as Extract<Node, { t: "list" }>;
  const max = list.max ?? 6;
  const min = 2;
  const name = useId();
  const ids = options.map((_, i) => String(i));

  const reorder = (from: number, to: number) => {
    let a = answer;
    if (answer === from) a = to;
    else if (from < answer && answer <= to) a = answer - 1;
    else if (to <= answer && answer < from) a = answer + 1;
    onChange(move(options, from, to), a);
  };
  const del = (i: number) => {
    const opts = options.filter((_, n) => n !== i);
    let a = answer === i ? 0 : answer > i ? answer - 1 : answer;
    a = Math.min(Math.max(0, a), Math.max(0, opts.length - 1));
    onChange(opts, a);
  };

  return (
    <div>
      <FieldLabel>{list.label}</FieldLabel>
      <p className="mt-0.5 text-[11.5px] text-ink-muted">Tick the correct answer. Drag to reorder.</p>
      <SortableList ids={ids} onReorder={reorder}>
        <ul className="mt-1.5 space-y-1.5">
          {options.map((opt, i) => (
            <SortableItem key={i} id={String(i)}>
              {({ handle }) => (
                <li className={`flex items-center gap-1.5 rounded-lg border px-1 py-1 ${i === answer ? "border-correct/40 bg-correct-soft" : "border-line bg-surface"}`}>
                  {handle}
                  <input
                    type="radio"
                    name={name}
                    checked={i === answer}
                    onChange={() => onChange(options, i)}
                    aria-label={`Mark option ${i + 1} as the correct answer`}
                    title="Mark as the correct answer"
                    className="h-4 w-4 shrink-0 cursor-pointer"
                    style={{ accentColor: "var(--color-correct, #16a34a)" }}
                  />
                  <input className="field" value={opt} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`} onChange={(e) => onChange(options.map((x, n) => (n === i ? e.target.value : x)), answer)} />
                  <button
                    type="button"
                    disabled={options.length <= min}
                    onClick={() => del(i)}
                    aria-label={`Delete option ${i + 1}`}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-wrong disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              )}
            </SortableItem>
          ))}
        </ul>
      </SortableList>
      {options.length < max && (
        <button type="button" className="mt-2 flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={() => onChange([...options, ""], answer)}>
          <Plus size={13} aria-hidden /> Add option
        </button>
      )}
    </div>
  );
}

function ObjectField({ node, value, onChange, label }: { node: Extract<Node, { t: "object" }>; value: any; onChange: (v: any) => void; label?: string }) {
  const title = label ?? node.label;
  if (node.optional && (value === null || value === undefined)) {
    return (
      <button type="button" className="btn-ghost" onClick={() => onChange(node.optional!.make())}>
        <Plus aria-hidden /> {node.optional.add}
      </button>
    );
  }
  const body = <div className="space-y-3">{renderFields(node.fields, value, onChange, node.custom)}</div>;
  if (!title) return body;
  return (
    <fieldset className="rounded-lg border border-line bg-canvas/40 p-3">
      <legend className="flex items-center gap-2 px-1 text-[12px] font-semibold">{title}</legend>
      {node.optional && (
        <div className="-mt-1 mb-3 text-right">
          <button type="button" className="text-[11.5px] font-medium text-wrong hover:underline" onClick={() => onChange(null)}>
            Remove
          </button>
        </div>
      )}
      {node.help && <p className="-mt-1 mb-2 text-[11.5px] text-ink-muted">{node.help}</p>}
      {body}
    </fieldset>
  );
}

const move = <T,>(arr: T[], from: number, to: number) => {
  const a = [...arr];
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
};

function RowButtons({ i, n, min, onMove, onDelete }: { i: number; n: number; min: number; onMove: (to: number) => void; onDelete: () => void }) {
  const btn = "grid h-7 w-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" className={btn} disabled={i === 0} onClick={() => onMove(i - 1)} aria-label="Move up"><ArrowUp size={14} /></button>
      <button type="button" className={btn} disabled={i === n - 1} onClick={() => onMove(i + 1)} aria-label="Move down"><ArrowDown size={14} /></button>
      <button type="button" className={`${btn} hover:!text-wrong`} disabled={n <= min} onClick={onDelete} aria-label="Delete"><Trash2 size={14} /></button>
    </span>
  );
}

/** A list of plain strings: inline inputs. */
function TextList({ node, value, onChange }: { node: Extract<Node, { t: "list" }>; value: string[]; onChange: (v: string[]) => void }) {
  const item = node.of as Extract<Node, { t: "text" }>;
  return (
    <div>
      <FieldLabel>{node.label}</FieldLabel>
      <Help>{node.help}</Help>
      <ul className="mt-1.5 space-y-1.5">
        {value.map((v, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-5 text-right text-[11px] font-medium tabular-nums text-ink-muted">{i + 1}</span>
            <input className="field" value={v} aria-label={`${item.label} ${i + 1}`} onChange={(e) => onChange(value.map((x, n) => (n === i ? e.target.value : x)))} />
            <RowButtons i={i} n={value.length} min={node.min ?? 0} onMove={(to) => onChange(move(value, i, to))} onDelete={() => onChange(value.filter((_, n) => n !== i))} />
          </li>
        ))}
      </ul>
      {value.length < node.max && (
        <button type="button" className="mt-2 flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={() => onChange([...value, ""])}>
          <Plus size={13} aria-hidden /> Add {item.label.toLowerCase()}
        </button>
      )}
    </div>
  );
}

/** A list of objects: Google-Forms-style reorderable cards. */
function ListField({ node, value, onChange }: { node: Extract<Node, { t: "list" }>; value: any[]; onChange: (v: any[]) => void }) {
  // When items carry a rich-text field (e.g. reading cards), open the first one
  // so the formatting toolbar is visible right away.
  const hasRich = node.of.t === "object" && Object.values((node.of as any).fields).some((f: any) => f?.t === "text" && f.rich);
  const [open, setOpen] = useState<number | null>(hasRich && value.length ? 0 : null);
  const [pending, setPending] = useState<{ item: any; index: number; title: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const isNested = node.of.t === "list";
  const union = node.of.t === "union" ? (node.of as Extract<Node, { t: "union" }>) : null;
  const titleKey = node.titleKey;
  const ids = value.map((_, i) => String(i));
  const addLabel = node.label.toLowerCase().replace(/s$/, "").split(" — ").pop();

  const replace = (i: number, v: any) => onChange(value.map((x, n) => (n === i ? v : x)));
  const reorder = (from: number, to: number) => {
    onChange(move(value, from, to));
    setOpen((o) => (o === from ? to : o === to ? from : o));
  };
  const duplicate = (i: number) => {
    const next = [...value];
    next.splice(i + 1, 0, duplicateItem(value[i]));
    onChange(next);
    setOpen(i + 1);
  };
  const toggleHidden = (i: number) => replace(i, { ...value[i], hidden: !value[i].hidden });
  const remove = (i: number, title: string) => {
    setPending({ item: value[i], index: i, title });
    onChange(value.filter((_, n) => n !== i));
    setOpen(null);
  };
  const undo = () => {
    if (!pending) return;
    const next = [...value];
    next.splice(Math.min(pending.index, value.length), 0, pending.item);
    onChange(next);
    setPending(null);
  };
  const add = (item: any) => {
    onChange([...value, item]);
    setOpen(value.length);
    setPicking(false);
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel>{node.label}</FieldLabel>
        <span className="text-[11px] text-ink-muted">{value.length} item{value.length === 1 ? "" : "s"}</span>
      </div>
      <Help>{node.help}</Help>

      <SortableList ids={ids} onReorder={reorder}>
        <ul className="mt-1.5 space-y-2">
          {value.map((item, i) => {
            const expanded = open === i;
            const hidden = Boolean(item.hidden);
            const title = node.itemTitle?.(item, i) ?? `Item ${i + 1}`;
            return (
              <SortableItem key={i} id={String(i)}>
                {({ handle }) => (
                  <li className={`overflow-hidden rounded-xl border bg-surface transition-shadow ${expanded ? "border-l-4 border-l-brand border-y-line border-r-line shadow-sm" : "border-line"} ${hidden ? "opacity-70" : ""}`}>
                    <div className="flex items-center gap-1 py-1 pl-1 pr-1.5">
                      {handle}
                      {titleKey ? (
                        <>
                          <button type="button" onClick={() => setOpen(expanded ? null : i)} aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} className="grid h-7 w-6 shrink-0 place-items-center text-ink-muted">
                            <ChevronDown size={14} className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} aria-hidden />
                          </button>
                          <span className="w-5 shrink-0 text-right text-[11px] font-medium tabular-nums text-ink-muted">{i + 1}</span>
                          <input
                            value={item[titleKey] ?? ""}
                            placeholder="Untitled"
                            aria-label={`${addLabel} title`}
                            onChange={(e) => replace(i, { ...item, [titleKey]: e.target.value })}
                            onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur(); }}
                            className="min-w-0 flex-1 rounded bg-transparent px-1.5 py-1 text-[13px] font-medium outline-none focus:bg-canvas"
                          />
                        </>
                      ) : (
                        <button type="button" onClick={() => setOpen(expanded ? null : i)} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-2 px-1.5 py-1.5 text-left text-[12.5px] font-medium">
                          <ChevronDown size={14} className={`shrink-0 text-ink-muted transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} aria-hidden />
                          <span className="truncate">{title}</span>
                        </button>
                      )}
                      {hidden && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-ink-muted" title="Hidden from trainees">
                          <EyeOff size={11} aria-hidden /> Hidden
                        </span>
                      )}
                      <CardMenu
                        canUp={i > 0}
                        canDown={i < value.length - 1}
                        hidden={hidden}
                        canDelete={value.length > (node.min ?? 0)}
                        onUp={() => reorder(i, i - 1)}
                        onDown={() => reorder(i, i + 1)}
                        onDuplicate={() => duplicate(i)}
                        onToggleHidden={() => toggleHidden(i)}
                        onDelete={() => remove(i, (titleKey ? item[titleKey] : title) || "this item")}
                      />
                    </div>
                    <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <div className="overflow-hidden">
                        {expanded && (
                          <div className="border-t border-line bg-canvas/40 p-3">
                            <FieldEditor node={node.of} value={item} label={isNested ? "" : undefined} onChange={(v) => replace(i, v)} />
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                )}
              </SortableItem>
            );
          })}
        </ul>
      </SortableList>

      {value.length < node.max && (
        union ? (
          <div className="relative mt-2 inline-block">
            <button type="button" className="flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={() => setPicking((p) => !p)} aria-haspopup="menu" aria-expanded={picking}>
              <Plus size={13} aria-hidden /> Add {addLabel}
            </button>
            {picking && (
              <div role="menu" className="absolute left-0 z-30 mt-1 w-56 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
                {Object.entries(union.variants).map(([key, v]) => (
                  <button key={key} type="button" role="menuitem" className="block w-full px-3 py-1.5 text-left text-[12.5px] hover:bg-canvas" onClick={() => add(sanitize({ [union.tag]: key }, union))}>
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <button type="button" className="mt-2 flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={() => add(node.make())}>
            <Plus size={13} aria-hidden /> Add {addLabel}
          </button>
        )
      )}

      {pending && <UndoToast message={`Deleted “${String(pending.title).slice(0, 40)}”.`} onUndo={undo} onDismiss={() => setPending(null)} />}
    </div>
  );
}

/** Keyed records (red flags): the key is an id other fields refer to. */
function MapField({ node, value, onChange }: { node: Extract<Node, { t: "map" }>; value: Record<string, any>; onChange: (v: Record<string, any>) => void }) {
  const entries = Object.entries(value);
  const rename = (from: string, raw: string) => {
    const to = raw.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30);
    if (!to || to === from || to in value) return;
    onChange(Object.fromEntries(entries.map(([k, v]) => (k === from ? [to, v] : [k, v]))));
  };
  return (
    <div>
      <FieldLabel>{node.label}</FieldLabel>
      <Help>{node.help}</Help>
      <ul className="mt-1.5 space-y-2">
        {entries.map(([k, v], i) => (
          <li key={i} className="rounded-lg border border-line bg-surface p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[11px] font-medium text-ink-muted">Flag id</span>
              <input
                className="field w-40 font-mono"
                defaultValue={k}
                aria-label="Red flag id"
                onBlur={(e) => {
                  rename(k, e.target.value);
                  e.target.value = Object.keys(value)[i] ?? k;
                }}
              />
              <span className="flex-1" />
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-md text-ink-muted hover:bg-canvas hover:text-wrong"
                aria-label={`Delete red flag ${k}`}
                onClick={() => {
                  if (!confirm(`Delete red flag "${k}"? Text marked with it becomes normal text.`)) return;
                  onChange(Object.fromEntries(entries.filter(([kk]) => kk !== k)));
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <FieldEditor node={node.of} value={v} label="" onChange={(nv) => onChange({ ...value, [k]: nv })} />
          </li>
        ))}
      </ul>
      {entries.length < node.max && (
        <button
          type="button"
          className="mt-2 flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline"
          onClick={() => {
            let n = entries.length + 1;
            while (`flag-${n}` in value) n++;
            onChange({ ...value, [`flag-${n}`]: node.make() });
          }}
        >
          <Plus size={13} aria-hidden /> Add red flag
        </button>
      )}
    </div>
  );
}
