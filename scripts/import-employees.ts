/**
 * Import a real recipient list and mint training tokens.
 *
 *   npx tsx scripts/import-employees.ts recipients.csv "Campaign name" [https://training.example]
 *
 * recipients.csv columns: department,name (name optional, admin-only)
 *   Network Ops,Aarav Sharma
 *   Finance,
 *
 * Writes links.csv (department,name,token,link) next to the input — feed the
 * link column into your mail tool / GoPhish as the landing URL per recipient.
 * Also logs an `email_sent` event per recipient (remove if GoPhish will
 * supply send events — see README).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const [file, campaignName, baseUrl = "http://localhost:3000"] = process.argv.slice(2);
if (!file || !campaignName) {
  console.error('Usage: npx tsx scripts/import-employees.ts recipients.csv "Campaign name" [baseUrl]');
  process.exit(1);
}

const db = new PrismaClient();
const token = () => randomBytes(9).toString("base64url"); // 12 url-safe chars, unguessable

async function main() {
  const lines = readFileSync(file, "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (/^department/i.test(lines[0])) lines.shift();
  const sentAt = new Date();
  const campaign = await db.campaign.create({ data: { name: campaignName, sentAt } });
  const out = ["department,name,token,link"];
  for (const line of lines) {
    const [department, name = ""] = line.split(",").map((s) => s.trim());
    const t = token();
    await db.employee.create({ data: { token: t, department, name: name || null, campaignId: campaign.id } });
    await db.event.create({ data: { token: t, type: "email_sent", createdAt: sentAt } });
    out.push([department, name, t, `${baseUrl}/t/${t}`].join(","));
  }
  const dest = file.replace(/\.csv$/i, "") + ".links.csv";
  writeFileSync(dest, out.join("\n"));
  console.log(`Created campaign "${campaignName}" with ${lines.length} recipients → ${dest}`);
}

main().finally(() => db.$disconnect());
