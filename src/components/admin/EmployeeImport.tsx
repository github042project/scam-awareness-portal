"use client";
/**
 * Admin → Employees
 *   1. Import a CSV (email, department, name) so those people can sign in.
 *   2. Check whether one address is on the list (for "I can't sign in").
 * Emails go to the server only to be hashed; they are never stored or shown.
 */
import { useActionState, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileUp, Search, ShieldCheck, Upload, UserX } from "lucide-react";
import { checkEmailAction, importEmployeesAction, type CheckState, type ImportState } from "@/app/admin/employee-actions";

type Campaign = { id: string; name: string; people: number };

const SAMPLE = "email,department,name\naarav.sharma@company.example,Network Ops,Aarav Sharma\npriya.n@company.example,Finance,";

function downloadLinks(state: Extract<ImportState, { ok: true }>) {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const rows = state.result.links.map((l) => [l.department, l.name, `${location.origin}/t/${l.token}`].map(esc).join(","));
  const blob = new Blob([["department,name,link", ...rows].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${state.campaign.replace(/[^\w-]+/g, "-").toLowerCase()}-links.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function EmployeeImport({ campaigns, total, canSignIn }: { campaigns: Campaign[]; total: number; canSignIn: number }) {
  const [state, importAction, importing] = useActionState<ImportState, FormData>(importEmployeesAction, null);
  const [check, checkAction, checking] = useActionState<CheckState, FormData>(checkEmailAction, null);
  const [campaign, setCampaign] = useState("new");
  const [fileName, setFileName] = useState("");

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight">Employees</h1>
          <p className="mt-1 text-[13px] text-ink-muted">Pre-register people for a targeted campaign and get a personal link for each. Anyone with the open link can still sign in themselves.</p>
        </div>
        <p className="text-[12.5px] text-ink-muted">
          <span className="font-semibold tabular-nums text-ink">{canSignIn}</span> of {total} can sign in by email
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Import */}
        <form action={importAction} className="card space-y-5 p-5">
          <div>
            <h2 className="text-[14px] font-semibold">Import a list</h2>
            <p className="mt-1 text-[12.5px] text-ink-muted">
              A CSV with <code className="rounded bg-canvas px-1">email,department,name</code>. Name is optional. Up to 5,000 people at a time.
            </p>
          </div>

          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-canvas/60 px-4 py-6 text-center transition-colors hover:border-ink/25">
            <FileUp size={20} className="text-ink-muted" aria-hidden />
            <span className="text-[13px] font-medium">{fileName || "Choose a CSV file"}</span>
            <span className="text-[12px] text-ink-muted">or paste the list below</span>
            <input type="file" name="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
          </label>

          <textarea name="pasted" rows={4} className="field font-mono text-[12px]" placeholder={SAMPLE} aria-label="Or paste the list" />

          <fieldset className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12.5px] font-medium">Campaign</span>
              <select name="campaign" value={campaign} onChange={(e) => setCampaign(e.target.value)} className="field mt-1">
                <option value="new">New campaign…</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.people})</option>
                ))}
              </select>
            </label>
            {campaign === "new" && (
              <label className="block">
                <span className="text-[12.5px] font-medium">New campaign name</span>
                <input name="campaignName" required className="field mt-1" placeholder="e.g. Q1 invoice simulation" maxLength={120} />
              </label>
            )}
          </fieldset>

          <label className="flex items-start gap-2.5 text-[13px]">
            <input type="checkbox" name="logSent" defaultChecked className="mt-0.5 accent-[var(--color-brand)]" />
            <span>
              Count them as sent the simulation email now
              <span className="block text-[12px] text-ink-muted">Untick if your mail tool or GoPhish will report sends itself.</span>
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-[12px] text-ink-muted">
              <ShieldCheck size={13} className="text-correct" aria-hidden /> Emails are turned into a one-way code. They&apos;re never stored.
            </p>
            <button type="submit" className="btn-primary" disabled={importing}>
              <Upload aria-hidden /> {importing ? "Importing…" : "Import"}
            </button>
          </div>

          {state && !state.ok && (
            <div role="alert" className="flex gap-2 rounded-lg border border-wrong/30 bg-wrong-soft px-3 py-2.5 text-[13px]">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-wrong" aria-hidden />
              <span>{state.error}</span>
            </div>
          )}
          {state?.ok && (
            <div role="status" className="space-y-3 rounded-lg border border-correct/30 bg-correct-soft px-3 py-3 text-[13px]">
              <p className="flex items-center gap-2 font-medium">
                <CheckCircle2 size={15} className="text-correct" aria-hidden />
                Imported into &ldquo;{state.campaign}&rdquo;: {state.result.added} added, {state.result.updated} already on the list (updated).
              </p>
              <p className="text-ink-muted">They can now sign in on the home page with their work email.</p>
              <button type="button" className="btn-ghost" onClick={() => downloadLinks(state)}>
                <Download aria-hidden /> Download personal links (CSV, no emails)
              </button>
            </div>
          )}
          {state && (state.ok ? state.result.skipped : state.skipped ?? []).length > 0 && (
            <details className="rounded-lg border border-line px-3 py-2 text-[12.5px]">
              <summary className="cursor-pointer font-medium">
                {(state.ok ? state.result.skipped : state.skipped!).length} row(s) skipped
              </summary>
              <ul className="mt-2 max-h-48 space-y-0.5 overflow-y-auto text-ink-muted">
                {(state.ok ? state.result.skipped : state.skipped!).map((s) => (
                  <li key={`${s.line}-${s.reason}`}>Line {s.line}: {s.reason}</li>
                ))}
              </ul>
            </details>
          )}
        </form>

        {/* Check one address */}
        <form action={checkAction} className="card h-fit space-y-3 p-5">
          <div>
            <h2 className="text-[14px] font-semibold">Check an email</h2>
            <p className="mt-1 text-[12.5px] text-ink-muted">Someone can&apos;t sign in? See if their address is on the list.</p>
          </div>
          <div className="flex gap-2">
            <input name="email" type="email" required className="field" placeholder="name@company.example" aria-label="Email to check" />
            <button type="submit" className="btn-ghost shrink-0" disabled={checking} aria-label="Check">
              <Search aria-hidden />
            </button>
          </div>
          {check && "error" in check && <p className="text-[12.5px] text-wrong">{check.error}</p>}
          {check && "found" in check && (
            check.found ? (
              <div className="rounded-lg bg-correct-soft px-3 py-2.5 text-[12.5px]">
                <p className="flex items-center gap-1.5 font-medium"><CheckCircle2 size={14} className="text-correct" aria-hidden /> On the list</p>
                <p className="mt-1 text-ink-muted">{check.department} · {check.campaign}</p>
                <a href={`/t/${check.token}`} target="_blank" rel="noreferrer" className="mt-1 inline-block font-medium text-brand-dark underline underline-offset-2">Open their training</a>
              </div>
            ) : (
              <div className="rounded-lg bg-canvas px-3 py-2.5 text-[12.5px]">
                <p className="flex items-center gap-1.5 font-medium"><UserX size={14} className="text-ink-muted" aria-hidden /> Not on the list</p>
                <p className="mt-1 text-ink-muted">Import them to let them sign in. Check the spelling too.</p>
              </div>
            )
          )}
        </form>
      </div>
    </div>
  );
}
