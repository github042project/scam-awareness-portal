"use server";
/**
 * Learner sign-in by work email. The email is hashed and compared; it is never
 * logged, stored or echoed back. On a match we remember the token in an
 * httpOnly cookie and open the learning path.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { emailHash, looksLikeEmail, LEARNER_COOKIE } from "@/lib/email-hash";

export async function signIn(_prev: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "");
  if (!looksLikeEmail(email)) return "Please enter your work email address.";

  const hash = emailHash(email);
  if (!hash) return "Email sign-in isn't set up yet. Please use the link from your training email.";

  const employee = await db.employee.findUnique({ where: { emailHash: hash }, select: { token: true } });
  if (!employee) return "This email isn't on the training list. Check the spelling, or contact the security team.";

  (await cookies()).set(LEARNER_COOKIE, employee.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60, // 60 days
  });
  redirect(`/t/${employee.token}`);
}

export async function signOut() {
  (await cookies()).delete(LEARNER_COOKIE);
  redirect("/");
}
