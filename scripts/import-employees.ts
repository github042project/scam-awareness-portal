/**
 * Import a real recipient list and mint training tokens.
 *
 *   npx tsx scripts/import-employees.ts recipients.csv "Campaign name" [https://training.example]
 *
 * recipients.csv columns: email,department,name (name optional, admin-only)
 *   aarav.sharma@company.example,Network Ops,Aarav Sharma
 *   priya.n@company.example,Finance,
 *
 * The email lets that person sign in on the home page. It is NOT stored:
 * only a keyed hash is saved (src/lib/email-hash.ts), so run this with the
 * same EMAIL_HASH_SECRET as the live site. Rows without an email (the old
 * department,name format) still work, but those people need their link.
 *
 * Writes recipients.links.csv (department,name,token,link) next to the input,
 * without emails. Feed the link column to your mail tool / GoPhish if you
 * also send personal links. Logs an `email_sent` event per recipient (remove
 * if GoPhish will supply send events, see README).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { emailHash, looksLikeEmail } from "../src/lib/email-hash";

const [file, campaignName, baseUrl = "http://localhost:3000"] = process.argv.slice(2);
if (!file || !campaignName) {
  console.error('Usage: npx tsx scripts/import-employees.ts recipients.csv "Campaign name" [baseUrl]');
  process.exit(1);
}
if (!process.env.EMAIL_HASH_SECRET) {
  console.warn("Warning: EMAIL_HASH_SECRET is not set, so emails are hashed with the dev secret and won't match on the live site.");
}

const db = new PrismaClient();
const token = () => randomBytes(9).toString("base64url"); // 12 url-safe chars, unguessable

async function main() {
  const lines = readFileSync(file, "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (/^(email|department)\b/i.test(lines[0])) lines.shift();
  const sentAt = new Date();
  const campaign = await db.campaign.create({ data: { name: campaignName, sentAt } });
  const out = ["department,name,token,link"];
  let withEmail = 0;
  let updated = 0;
  for (const line of lines) {
    const cells = line.split(",").map((s) => s.trim());
    const email = cells[0]?.includes("@") ? cells.shift()! : "";
    const [department = "Unknown", name = ""] = cells;
    if (email && !looksLikeEmail(email)) {
      console.warn(`Skipping a row with an invalid email (line: department ${department}).`);
      continue;
    }
    const hash = email ? emailHash(email) : null;

    // Same person in a later campaign: keep their record (and progress), move it to this campaign.
    const existing = hash ? await db.employee.findUnique({ where: { emailHash: hash } }) : null;
    const t = existing?.token ?? token();
    if (existing) {
      await db.employee.update({ where: { token: t }, data: { department, name: name || existing.name, campaignId: campaign.id } });
      updated++;
    } else {
      await db.employee.create({ data: { token: t, emailHash: hash, department, name: name || null, campaignId: campaign.id } });
    }
    if (hash) withEmail++;
    await db.event.create({ data: { token: t, type: "email_sent", createdAt: sentAt } });
    out.push([department, name, t, `${baseUrl}/t/${t}`].join(","));
  }
  const dest = file.replace(/\.csv$/i, "") + ".links.csv";
  writeFileSync(dest, out.join("\n"));
  console.log(`Campaign "${campaignName}": ${out.length - 1} recipients (${withEmail} can sign in by email, ${updated} already existed) → ${dest}`);
}

main().finally(() => db.$disconnect());
