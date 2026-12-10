/**
 * Seeds one campaign, ~50 dummy employees and a realistic trail of events so
 * the admin dashboard renders on first run.
 *
 * Deterministic (seeded RNG) so numbers are stable between resets.
 * Also creates three easy-to-type demo tokens for trying the course:
 *   /t/demo        — fresh (email sent, nothing else)
 *   /t/demo2       — fresh
 *   /t/demo-done   — already completed (shows the finished state)
 * and two demo sign-in emails (stored only as hashes, see src/lib/email-hash.ts):
 *   demo@company.example → /t/demo2,  done@company.example → /t/demo-done
 *
 * `tsx prisma/seed.ts` wipes and reseeds; `--if-empty` only seeds a fresh DB.
 */
import { PrismaClient } from "@prisma/client";
import { DEMO_EMAILS, emailHash } from "../src/lib/email-hash";

const db = new PrismaClient();

/** Give the demo learners their sign-in emails (as hashes). Safe to re-run. */
async function linkDemoEmails() {
  for (const [email, tok] of Object.entries(DEMO_EMAILS)) {
    const hash = emailHash(email);
    if (!hash) return console.log("EMAIL_HASH_SECRET not set — skipping demo sign-in emails.");
    await db.employee.updateMany({ where: { emailHash: hash, NOT: { token: tok } }, data: { emailHash: null } });
    await db.employee.updateMany({ where: { token: tok }, data: { emailHash: hash } });
  }
}

// Mulberry32 — tiny deterministic PRNG
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const chance = (p: number) => rand() < p;
const token = () =>
  Array.from({ length: 10 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(rand() * 31)]).join("");

// Department → base click probability (some teams are more susceptible)
const DEPARTMENTS: Record<string, number> = {
  "Customer Care": 0.72,
  Sales: 0.66,
  Marketing: 0.58,
  Finance: 0.5,
  HR: 0.54,
  "Network Ops": 0.38,
  IT: 0.24,
  Legal: 0.42,
};
const FIRST = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Ananya", "Ishaan", "Sara", "Vikram", "Priya", "Arjun", "Neha", "Karan", "Riya", "Aditya", "Pooja", "Siddharth", "Tara", "Nikhil", "Zoya"];
const LAST = ["Sharma", "Iyer", "Khan", "Reddy", "Gupta", "Nair", "Singh", "Das", "Mehta", "Bose", "Patel", "Rao", "Joshi", "Kapoor"];
const LESSONS = ["how-you-got-phished", "spotting-phishing", "protect-yourself", "if-you-clicked"];

const HOUR = 3600_000;

async function main() {
  // --if-empty: used by the deploy build so redeploys never wipe real data
  if (process.argv.includes("--if-empty") && (await db.campaign.count()) > 0) {
    await linkDemoEmails(); // existing databases still get the demo sign-in addresses
    console.log("Database already has data — skipping seed.");
    return;
  }
  await db.event.deleteMany();
  await db.employee.deleteMany();
  await db.campaign.deleteMany();

  const sentAt = new Date(Date.now() - 14 * 24 * HOUR);
  sentAt.setHours(9, 30, 0, 0);
  const campaign = await db.campaign.create({
    data: { name: "Q4 'KYC update required' simulation", sentAt },
  });

  const events: { token: string; type: string; value?: string; createdAt: Date }[] = [];
  const at = (base: Date, minHours: number, maxHours: number) =>
    new Date(base.getTime() + (minHours + rand() * (maxHours - minHours)) * HOUR);

  const depts = Object.keys(DEPARTMENTS);
  for (let i = 0; i < 50; i++) {
    const department = depts[i % depts.length];
    const t = token();
    await db.employee.create({
      data: { token: t, name: `${pick(FIRST)} ${pick(LAST)}`, department, campaignId: campaign.id },
    });
    events.push({ token: t, type: "email_sent", createdAt: sentAt });

    const clicked = chance(DEPARTMENTS[department]);
    // Reporters: careful employees often report instead of clicking
    if (chance(clicked ? 0.08 : 0.4)) {
      events.push({ token: t, type: "phish_reported", createdAt: at(sentAt, 0.2, 30) });
    }
    if (!clicked) continue;

    // Clicks cluster in the first day, with a long tail (exponential-ish)
    const delayH = -Math.log(1 - rand() * 0.98) * 18;
    const clickAt = new Date(sentAt.getTime() + delayH * HOUR);
    events.push({ token: t, type: "link_clicked", createdAt: clickAt });

    // Funnel: lessons in order → quiz. Each lesson loses a few people.
    let cursor = at(clickAt, 0.02, 0.1);
    let lessonsDone = 0;
    for (const slug of LESSONS) {
      if (!chance(lessonsDone === 0 ? 0.88 : 0.93)) break;
      cursor = at(cursor, 0.04, 0.12);
      events.push({ token: t, type: "lesson_completed", value: slug, createdAt: cursor });
      lessonsDone++;
    }
    if (lessonsDone === LESSONS.length && chance(0.85)) {
      cursor = at(cursor, 0.05, 0.3);
      events.push({ token: t, type: "quiz_passed", value: String(pick([89, 89, 89, 100, 100])), createdAt: cursor });
    }
  }

  // Demo tokens for local testing
  for (const t of ["demo", "demo2", "demo-done"]) {
    await db.employee.create({ data: { token: t, name: "Demo User", department: "IT", campaignId: campaign.id } });
    events.push({ token: t, type: "email_sent", createdAt: sentAt });
  }
  await linkDemoEmails();
  const now = new Date();
  events.push(
    { token: "demo-done", type: "link_clicked", createdAt: now },
    ...LESSONS.map((value) => ({ token: "demo-done", type: "lesson_completed", value, createdAt: now })),
    { token: "demo-done", type: "quiz_passed", value: "89", createdAt: now },
  );

  // Never seed events in the future
  const clean = events.map((e) => ({ ...e, createdAt: e.createdAt > now ? now : e.createdAt }));
  await db.event.createMany({ data: clean });
  console.log(`Seeded campaign "${campaign.name}", 53 employees, ${clean.length} events.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
