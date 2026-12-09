"use client";
/** Admin login (security team only — employees never see this). */
import { useActionState } from "react";
import { login } from "../actions";
import { BrandLogo } from "@/components/BrandLogo";

export default function AdminLogin() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main id="main" className="console grid min-h-screen place-items-center p-6">
      <form action={action} className="card w-full max-w-[340px] space-y-3.5 p-6">
        <BrandLogo tag="Admin" />
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight">Sign in to the console</h1>
          <p className="text-[12.5px] text-ink-muted">Security team only</p>
        </div>
        <div>
          <label htmlFor="user" className="block text-[12px] font-medium">Username</label>
          <input id="user" name="user" required autoComplete="username" className="field mt-1" />
        </div>
        <div>
          <label htmlFor="password" className="block text-[12px] font-medium">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="field mt-1" />
        </div>
        {error && <p role="alert" className="text-[12.5px] font-medium text-wrong">{error}</p>}
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
        {/* Setup hint only in local dev, never on the hosted site */}
        {process.env.NODE_ENV !== "production" && (
          <p className="text-[11.5px] text-ink-muted">Dev hint: credentials come from ADMIN_USER / ADMIN_PASSWORD in .env.</p>
        )}
      </form>
    </main>
  );
}
