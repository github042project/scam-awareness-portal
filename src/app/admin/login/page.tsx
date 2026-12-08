"use client";
/** Admin login (security team only — employees never see this). */
import { useActionState } from "react";
import { login } from "../actions";
import { BrandLogo } from "@/components/BrandLogo";

export default function AdminLogin() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main id="main" className="grid min-h-screen place-items-center p-6">
      <form action={action} className="card w-full max-w-sm space-y-4 p-6">
        <BrandLogo />
        <h1 className="text-xl font-bold">Admin sign-in</h1>
        <div>
          <label htmlFor="user" className="block text-sm font-semibold">Username</label>
          <input id="user" name="user" required autoComplete="username" className="mt-1 w-full rounded-xl border border-line px-3 py-2 outline-none focus:border-brand" />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-semibold">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="mt-1 w-full rounded-xl border border-line px-3 py-2 outline-none focus:border-brand" />
        </div>
        {error && <p role="alert" className="text-sm font-medium text-wrong">{error}</p>}
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
        {/* Setup hint only in local dev, never on the hosted site */}
        {process.env.NODE_ENV !== "production" && (
          <p className="text-xs text-ink-muted">Dev hint: credentials come from ADMIN_USER / ADMIN_PASSWORD in .env.</p>
        )}
      </form>
    </main>
  );
}
