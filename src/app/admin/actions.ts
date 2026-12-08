"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, checkCredentials } from "@/lib/auth";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const session = await checkCredentials(String(form.get("user") ?? ""), String(form.get("password") ?? ""));
  if (!session) return "Those credentials didn't match.";
  (await cookies()).set(ADMIN_COOKIE, session, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}
