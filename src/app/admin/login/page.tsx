"use client";
/** Admin login (security team only — employees never see this). */
import { useActionState } from "react";
import { login } from "../actions";
import { BrandLogo } from "@/components/BrandLogo";

export default function AdminLogin() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main id="main" className="sidebar grid min-h-screen place-items-center p-6">
      <form action={action} className="card animate-rise w-full max-w-sm space-y-4 p-7 shadow-2xl">
        <BrandLogo />
        <div>
          <h1 className="text-xl font-bold">Admin sign-in</h1>
          <p className="text-sm text-ink-muted">Security team console</p>
        </div>
        <div>
          <label htmlFor="user" className="block text-sm font-semibold">Username</label>
          <input id="user" name="user" required autoComplete="username" className="field mt-1" />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-semibold">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="field mt-1" />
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
