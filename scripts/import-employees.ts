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
 * same EMAIL_HASH_SECRET as the live site. Rows without a valid email are
 * skipped. The admin console's Employees page does the same from the browser.
 *
 * Writes recipients.links.csv (department,name,token,link) next to the input,
 * without emails. Feed the link column to your mail tool / GoPhish if you
 * also send personal links. Logs an `email_sent` event per recipient (remove
 * if GoPhish will supply send events, see README).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { importEmployees, parseEmployeeCsv } from "../src/lib/import-employees";

const [file, campaignName, baseUrl = "http://localhost:3000"] = process.argv.slice(2);
if (!file || !campaignName) {
  console.error('Usage: npx tsx scripts/import-employees.ts recipients.csv "Campaign name" [baseUrl]');
  process.exit(1);
}
if (!process.env.EMAIL_HASH_SECRET) {
  console.warn("Warning: EMAIL_HASH_SECRET is not set, so emails are hashed with the dev secret and won't match on the live site.");
}

const db = new PrismaClient();

async function main() {
  const { rows, skipped } = parseEmployeeCsv(readFileSync(file, "utf8"));
  const campaign = await db.campaign.create({ data: { name: campaignName, sentAt: new Date() } });
  const res = await importEmployees(db, rows, campaign.id);
  const out = ["department,name,token,link", ...res.links.map((l) => [l.department, l.name, l.token, `${baseUrl}/t/${l.token}`].join(","))];
  const dest = file.replace(/\.csv$/i, "") + ".links.csv";
  writeFileSync(dest, out.join("\n"));
  for (const s of [...skipped, ...res.skipped]) console.warn(`Skipped line ${s.line}: ${s.reason}`);
  console.log(`Campaign "${campaignName}": ${res.added} added, ${res.updated} already existed → ${dest}`);
}

main().finally(() => db.$disconnect());
