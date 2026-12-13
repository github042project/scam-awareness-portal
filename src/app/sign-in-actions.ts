"use server";
/**
 * Learner sign-in by email.
 *
 * The link is open to anyone: whoever enters a valid email is let in. The
 * address is never logged, stored or echoed back — only a keyed hash is kept
 * (see email-hash.ts), so the same person always lands on the same training
 * and is counted once, but the database never holds a list of addresses.
 *
 *   • known hash  → reuse that token (keeps their progress)
 *   • new hash    → create a learner under the open "Anyone with the link"
 *                   campaign, so public sign-ups stay separate from targeted
 *                   campaigns imported on the admin Employees page
 *
 * We then remember the token in an httpOnly cookie and open the learning path.
 */
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { signToken } from "@/lib/access-token";
import { emailHash, looksLikeEmail, LEARNER_COOKIE } from "@/lib/email-hash";
import { mailDomainExists } from "@/lib/email-domain";

/** The campaign that people who self-register from a shared link belong to. */
const OPEN_CAMPAIGN = "Anyone with the link";
const newToken = () => randomBytes(9).toString("base64url"); // 12 url-safe chars, unguessable

/** Find (or create once) the campaign that open sign-ups are grouped under. */
async function openCampaignId(): Promise<string> {
  const existing = await db.campaign.findFirst({ where: { name: OPEN_CAMPAIGN }, select: { id: true } });
  if (existing) return existing.id;
  return (await db.campaign.create({ data: { name: OPEN_CAMPAIGN, sentAt: new Date() }, select: { id: true } })).id;
}

export async function signIn(_prev: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "");
  if (!looksLikeEmail(email)) return "Please enter a valid email address.";

  // The domain must actually accept mail — catches typos and made-up domains.
  if (!(await mailDomainExists(email))) {
    return "We couldn't find that email's provider. Please check the spelling (for example gmail.com).";
  }

  const hash = emailHash(email);
  if (!hash) return "Sign-in isn't set up yet. Please try again later, or use the link from your email.";

  // Same person as before? Keep their token (and progress). Otherwise sign them up.
  let employee = await db.employee.findUnique({ where: { emailHash: hash }, select: { token: true } });
  if (!employee) {
    const campaignId = await openCampaignId();
    employee = await db.employee.create({
      data: { token: newToken(), emailHash: hash, department: "Public", campaignId },
      select: { token: true },
    });
  }

  (await cookies()).set(LEARNER_COOKIE, employee.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60, // 60 days
  });
  redirect(`/t/${signToken(employee.token) ?? employee.token}`);
}

export async function signOut() {
  (await cookies()).delete(LEARNER_COOKIE);
  redirect("/");
}
