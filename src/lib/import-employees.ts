/**
 * Import a recipient list (shared by the admin "Employees" page and
 * scripts/import-employees.ts).
 *
 * CSV columns: email,department,name   (header row optional, name optional)
 *   aarav.sharma@company.example,Network Ops,Aarav Sharma
 *
 * Emails are never stored: each becomes a keyed hash (src/lib/email-hash.ts)
 * that the sign-in page can match. Someone already on the list keeps their
 * token and progress; their department/name are updated and they move to
 * the chosen campaign.
 */
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { emailHash, looksLikeEmail } from "./email-hash";
import { signToken } from "./access-token";

export type ImportRow = { line: number; email: string; department: string; name: string };
export type ImportResult = {
  added: number;
  updated: number;
  skipped: { line: number; reason: string }[];
  /**
   * For the downloadable links file. No emails.
   * `link` is the value to put after /t/ — a signed, expiring token when
   * TOKEN_SECRET is set, otherwise the bare token (back-compatible).
   */
  links: { department: string; name: string; token: string; link: string }[];
};

export const MAX_ROWS = 5000;
/** How long an issued training link stays valid. */
const LINK_TTL_DAYS = Number(process.env.TOKEN_TTL_DAYS) || 30;
const newToken = () => randomBytes(9).toString("base64url"); // 12 url-safe chars, unguessable

/** A tiny CSV reader: commas, optional "quoted, fields", header row skipped. */
export function parseEmployeeCsv(text: string): { rows: ImportRow[]; skipped: ImportResult["skipped"] } {
  const rows: ImportRow[] = [];
  const skipped: ImportResult["skipped"] = [];
  text.replace(/^﻿/, "").split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    if (!raw.trim()) return;
    const cells = (raw.match(/("([^"]|"")*"|[^,]*)(,|$)/g) ?? [])
      .map((c) => c.replace(/,$/, "").trim().replace(/^"(.*)"$/, "$1").replace(/""/g, '"').trim())
      .slice(0, 3);
    if (line === 1 && /^e-?mail/i.test(cells[0] ?? "")) return; // header
    const [email = "", department = "", name = ""] = cells;
    if (!email) return skipped.push({ line, reason: "No email" });
    if (!looksLikeEmail(email)) return skipped.push({ line, reason: "Not a valid email" });
    rows.push({ line, email, department: department.slice(0, 80) || "Unknown", name: name.slice(0, 120) });
  });
  return { rows, skipped };
}

export async function importEmployees(
  db: PrismaClient,
  rows: ImportRow[],
  campaignId: string,
  { logSent = true, sentAt = new Date() }: { logSent?: boolean; sentAt?: Date } = {},
): Promise<ImportResult> {
  const skipped: ImportResult["skipped"] = [];

  // Hash, and keep only the last row for any repeated email
  const byHash = new Map<string, ImportRow>();
  for (const r of rows) {
    const h = emailHash(r.email);
    if (!h) throw new Error("EMAIL_HASH_SECRET is not set, so emails can't be matched at sign-in.");
    const prev = byHash.get(h);
    if (prev) skipped.push({ line: prev.line, reason: `Same email again on line ${r.line}` });
    byHash.set(h, r);
  }

  const hashes = [...byHash.keys()];
  const existing = new Map<string, { token: string; name: string | null }>();
  for (let i = 0; i < hashes.length; i += 500) {
    const found = await db.employee.findMany({ where: { emailHash: { in: hashes.slice(i, i + 500) } }, select: { emailHash: true, token: true, name: true } });
    found.forEach((e) => existing.set(e.emailHash!, e));
  }

  const links: ImportResult["links"] = [];
  const create: { token: string; emailHash: string; department: string; name: string | null; campaignId: string }[] = [];
  const updates = [];
  for (const [h, r] of byHash) {
    const ex = existing.get(h);
    const token = ex?.token ?? newToken();
    if (ex) {
      updates.push(db.employee.update({ where: { token }, data: { department: r.department, name: r.name || ex.name, campaignId } }));
    } else {
      create.push({ token, emailHash: h, department: r.department, name: r.name || null, campaignId });
    }
    links.push({ department: r.department, name: r.name, token, link: signToken(token, LINK_TTL_DAYS) ?? token });
  }

  for (let i = 0; i < create.length; i += 1000) await db.employee.createMany({ data: create.slice(i, i + 1000) });
  for (let i = 0; i < updates.length; i += 200) await db.$transaction(updates.slice(i, i + 200));
  if (logSent) {
    const events = links.map((l) => ({ token: l.token, type: "email_sent", createdAt: sentAt }));
    for (let i = 0; i < events.length; i += 1000) await db.event.createMany({ data: events.slice(i, i + 1000) });
  }

  return { added: create.length, updated: updates.length, skipped, links };
}
