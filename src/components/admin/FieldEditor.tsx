"use client";
/**
 * Renders an editing form for any part of the course content, driven by the
 * schema in src/lib/content-schema.ts. Supports text, numbers, toggles,
 * choices, nested groups, reorderable lists, keyed maps (red flags) and
 * "union" blocks (lesson content blocks).
 */
import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImageIcon, Plus, Trash2, Upload, Video } from "lucide-react";
import { sanitize, type Node } from "@/lib/content-schema";

/* eslint-disable @typescript-eslint/no-explicit-any */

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
          <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label={node.label}>
            {node.options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={value === o.value}
                onClick={() => onChange(o.value)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  value === o.value ? "border-brand bg-brand text-white" : "border-line bg-surface hover:bg-canvas"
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
        <div className="space-y-4">
          <div>
            <FieldLabel>Block type</FieldLabel>
            <select
              className="field mt-1.5 max-w-xs"
              value={tag}
              onChange={(e) => onChange(sanitize({ [node.tag]: e.target.value, text: value?.text, title: value?.title }, node))}
            >
              {Object.entries(node.variants).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          {Object.entries(variant.fields).map(([k, child]) => (
            <FieldEditor key={k} node={child} value={value?.[k]} onChange={(v) => onChange({ ...value, [k]: v })} />
          ))}
        </div>
      );
    }
  }
}

/* ---------------------------------------------------------------- basics */

function FieldLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink">
      {children}
    </label>
  );
}
function Help({ children, id }: { children?: React.ReactNode; id?: string }) {
  return children ? <p id={id} className="mt-1 text-xs text-ink-muted">{children}</p> : null;
}

function TextField({ node, value, onChange }: { node: Extract<Node, { t: "text" }>; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const rows = Math.min(10, Math.max(2, Math.ceil(value.length / 80)));
  return (
    <div>
      <FieldLabel htmlFor={id}>{node.label}</FieldLabel>
      {node.multiline ? (
        <textarea id={id} rows={rows} className="field mt-1.5 resize-y leading-relaxed" value={value} maxLength={node.max ?? 3000} onChange={(e) => onChange(e.target.value)} aria-describedby={node.help ? `${id}-h` : undefined} />
      ) : (
        <input id={id} className="field mt-1.5" value={value} maxLength={node.max ?? 3000} onChange={(e) => onChange(e.target.value)} aria-describedby={node.help ? `${id}-h` : undefined} />
      )}
      <Help id={`${id}-h`}>{node.help}</Help>
      {node.upload && <MediaUpload kind={node.upload} value={value} onChange={onChange} />}
    </div>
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
        className="field mt-1.5 w-32"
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
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-3 text-sm font-semibold">
        <span className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-brand" : "bg-line"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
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
    <div className="mt-3 rounded-xl border border-dashed border-line bg-canvas/60 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => input.current?.click()} disabled={pct !== null}>
          <Upload size={16} aria-hidden /> {kind === "video" ? "Upload a video" : "Upload an image"}
        </button>
        {value && kind === "image" && (
          <button type="button" className="text-sm font-medium text-ink-muted underline-offset-4 hover:underline" onClick={() => onChange("")}>
            Remove image
          </button>
        )}
        <span className="text-xs text-ink-muted">{kind === "video" ? "MP4 or WebM, up to 500 MB" : "PNG, JPG or WebP, up to 8 MB"}</span>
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
          <div className="h-2 overflow-hidden rounded-full bg-line">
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
            <video key={value} src={value} controls preload="metadata" className="aspect-video w-full max-w-md rounded-lg bg-black" />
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

function ObjectField({ node, value, onChange, label }: { node: Extract<Node, { t: "object" }>; value: any; onChange: (v: any) => void; label?: string }) {
  const title = label ?? node.label;
  if (node.optional && (value === null || value === undefined)) {
    return (
      <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => onChange(node.optional!.make())}>
        <Plus size={16} aria-hidden /> {node.optional.add}
      </button>
    );
  }
  const body = (
    <div className="space-y-4">
      {Object.entries(node.fields).map(([k, child]) => (
        <FieldEditor key={k} node={child} value={value?.[k]} onChange={(v) => onChange({ ...value, [k]: v })} />
      ))}
    </div>
  );
  if (!title) return body;
  return (
    <fieldset className="rounded-xl border border-line bg-canvas/40 p-4">
      <legend className="flex items-center gap-2 px-1 text-sm font-bold">{title}</legend>
      {node.optional && (
        <div className="-mt-1 mb-3 text-right">
          <button type="button" className="text-xs font-semibold text-wrong hover:underline" onClick={() => onChange(null)}>
            Remove
          </button>
        </div>
      )}
      {node.help && <p className="-mt-1 mb-3 text-xs text-ink-muted">{node.help}</p>}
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
  const btn = "grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" className={btn} disabled={i === 0} onClick={() => onMove(i - 1)} aria-label="Move up"><ArrowUp size={16} /></button>
      <button type="button" className={btn} disabled={i === n - 1} onClick={() => onMove(i + 1)} aria-label="Move down"><ArrowDown size={16} /></button>
      <button type="button" className={`${btn} hover:!text-wrong`} disabled={n <= min} onClick={onDelete} aria-label="Delete"><Trash2 size={16} /></button>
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
      <ul className="mt-2 space-y-2">
        {value.map((v, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-6 text-right text-xs font-semibold text-ink-muted">{i + 1}</span>
            <input className="field" value={v} aria-label={`${item.label} ${i + 1}`} onChange={(e) => onChange(value.map((x, n) => (n === i ? e.target.value : x)))} />
            <RowButtons i={i} n={value.length} min={node.min ?? 0} onMove={(to) => onChange(move(value, i, to))} onDelete={() => onChange(value.filter((_, n) => n !== i))} />
          </li>
        ))}
      </ul>
      {value.length < node.max && (
        <button type="button" className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline" onClick={() => onChange([...value, ""])}>
          <Plus size={16} aria-hidden /> Add {item.label.toLowerCase()}
        </button>
      )}
    </div>
  );
}

/** A list of objects: collapsible, reorderable cards. */
function ListField({ node, value, onChange }: { node: Extract<Node, { t: "list" }>; value: any[]; onChange: (v: any[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const isNested = node.of.t === "list";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel>{node.label}</FieldLabel>
        <span className="text-xs text-ink-muted">{value.length} item{value.length === 1 ? "" : "s"}</span>
      </div>
      <Help>{node.help}</Help>
      <ul className="mt-2 space-y-2">
        {value.map((item, i) => {
          const expanded = open === i;
          const title = node.itemTitle?.(item, i) ?? `Item ${i + 1}`;
          return (
            <li key={i} className={`overflow-hidden rounded-xl border bg-surface transition-shadow ${expanded ? "border-brand/40 shadow-md" : "border-line"}`}>
              <div className="flex items-center gap-2 pr-2">
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : i)}
                  aria-expanded={expanded}
                  className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-sm font-medium"
                >
                  <ChevronDown size={16} className={`shrink-0 text-ink-muted transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} aria-hidden />
                  <span className="truncate">{title}</span>
                </button>
                <RowButtons
                  i={i}
                  n={value.length}
                  min={node.min ?? 0}
                  onMove={(to) => {
                    onChange(move(value, i, to));
                    if (open === i) setOpen(to);
                  }}
                  onDelete={() => {
                    if (!confirm(`Delete "${title.slice(0, 60)}"?`)) return;
                    onChange(value.filter((_, n) => n !== i));
                    setOpen(null);
                  }}
                />
              </div>
              <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  {expanded && (
                    <div className="border-t border-line bg-canvas/40 p-4">
                      <FieldEditor node={node.of} value={item} label={isNested ? "" : undefined} onChange={(v) => onChange(value.map((x, n) => (n === i ? v : x)))} />
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {value.length < node.max && (
        <button
          type="button"
          className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          onClick={() => {
            onChange([...value, node.make()]);
            setOpen(value.length);
          }}
        >
          <Plus size={16} aria-hidden /> Add {node.label.toLowerCase().replace(/s$/, "").split(" — ").pop()}
        </button>
      )}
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
      <ul className="mt-2 space-y-3">
        {entries.map(([k, v], i) => (
          <li key={i} className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-muted">🚩 id</span>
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
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-wrong"
                aria-label={`Delete red flag ${k}`}
                onClick={() => {
                  if (!confirm(`Delete red flag "${k}"? Text marked with it becomes normal text.`)) return;
                  onChange(Object.fromEntries(entries.filter(([kk]) => kk !== k)));
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <FieldEditor node={node.of} value={v} label="" onChange={(nv) => onChange({ ...value, [k]: nv })} />
          </li>
        ))}
      </ul>
      {entries.length < node.max && (
        <button
          type="button"
          className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          onClick={() => {
            let n = entries.length + 1;
            while (`flag-${n}` in value) n++;
            onChange({ ...value, [`flag-${n}`]: node.make() });
          }}
        >
          <Plus size={16} aria-hidden /> Add red flag
        </button>
      )}
    </div>
  );
}
