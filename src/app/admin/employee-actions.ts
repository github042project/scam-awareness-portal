"use server";
/**
 * Admin: import employees (who may sign in by email) and check one address.
 * Every action re-checks the admin session. Emails are hashed, never stored.
 */
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin-guard";
import { emailHash, looksLikeEmail } from "@/lib/email-hash";
import { importEmployees, MAX_ROWS, parseEmployeeCsv, type ImportResult } from "@/lib/import-employees";

export type ImportState =
  | { ok: true; result: ImportResult; campaign: string }
  | { ok: false; error: string; skipped?: ImportResult["skipped"] }
  | null;

const MAX_BYTES = 2 * 1024 * 1024;

export async function importEmployeesAction(_prev: ImportState, form: FormData): Promise<ImportState> {
  if (!(await isAdmin())) return { ok: false, error: "Your admin session has expired. Please sign in again." };
  if (!emailHash("check@example.com")) {
    return { ok: false, error: "EMAIL_HASH_SECRET isn't set on the server, so email sign-in is off. Add it in your hosting settings and redeploy first." };
  }

  // The list: an uploaded .csv, or text pasted into the box
  const file = form.get("file");
  let text = String(form.get("pasted") ?? "");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return { ok: false, error: "That file is too large (max 2 MB)." };
    text = await file.text();
  }
  if (!text.trim()) return { ok: false, error: "Choose a CSV file or paste the list first." };

  const { rows, skipped } = parseEmployeeCsv(text);
  if (rows.length > MAX_ROWS) return { ok: false, error: `That's ${rows.length} people. Import at most ${MAX_ROWS} at a time.` };
  if (!rows.length) return { ok: false, error: "No rows with a valid email were found.", skipped };

  // Which campaign they belong to
  const choice = String(form.get("campaign") ?? "new");
  let campaign: { id: string; name: string } | null;
  if (choice === "new") {
    const name = String(form.get("campaignName") ?? "").trim().slice(0, 120);
    if (!name) return { ok: false, error: "Give the new campaign a name." };
    campaign = await db.campaign.create({ data: { name, sentAt: new Date() }, select: { id: true, name: true } });
  } else {
    campaign = await db.campaign.findUnique({ where: { id: choice }, select: { id: true, name: true } });
    if (!campaign) return { ok: false, error: "That campaign no longer exists. Reload the page." };
  }

  try {
    const result = await importEmployees(db, rows, campaign.id, { logSent: form.get("logSent") === "on" });
    result.skipped = [...skipped, ...result.skipped].sort((a, b) => a.line - b.line);
    revalidatePath("/admin", "layout");
    return { ok: true, result, campaign: campaign.name };
  } catch {
    return { ok: false, error: "Couldn't save to the database. Nothing may have been imported; please try again." };
  }
}

export type CheckState = { email: string; found: boolean; department?: string; campaign?: string; token?: string } | { error: string } | null;

/** Is this address on the training list? (Helps when someone can't sign in.) */
export async function checkEmailAction(_prev: CheckState, form: FormData): Promise<CheckState> {
  if (!(await isAdmin())) return { error: "Your admin session has expired. Please sign in again." };
  const email = String(form.get("email") ?? "").trim();
  if (!looksLikeEmail(email)) return { error: "Enter a full email address." };
  const hash = emailHash(email);
  if (!hash) return { error: "EMAIL_HASH_SECRET isn't set on the server." };
  const e = await db.employee.findUnique({ where: { emailHash: hash }, select: { department: true, token: true, campaign: { select: { name: true } } } });
  return e ? { email, found: true, department: e.department, campaign: e.campaign.name, token: e.token } : { email, found: false };
}
