"use client";
/** The one field on the sign-in page: a work email. Nothing else is asked. */
import { useActionState } from "react";
import { ArrowRight, Lock } from "lucide-react";
import { signIn } from "@/app/sign-in-actions";

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="panel mt-8 p-6" noValidate>
      <label htmlFor="email" className="block text-[13.5px] font-medium">
        Work email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        placeholder="name@company.example"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "email-error" : "email-help"}
        className={`mt-2 h-11 w-full rounded-lg border bg-surface px-3.5 text-[14.5px] outline-none transition-colors placeholder:text-ink-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10 ${
          error ? "border-wrong" : "border-line"
        }`}
      />
      {error && (
        <p id="email-error" role="alert" className="mt-2 text-[13.5px] text-wrong">
          {error}
        </p>
      )}

      <button className="btn-cta mt-5 w-full" disabled={pending}>
        {pending ? "Checking…" : "Continue"} {!pending && <ArrowRight size={17} aria-hidden />}
      </button>

      <p id="email-help" className="mt-4 flex gap-2 text-[13px] leading-snug text-ink-muted">
        <Lock size={14} className="mt-0.5 shrink-0" aria-hidden />
        Your email is only used to find your training. It isn&apos;t stored, and we never ask for a password.
      </p>
    </form>
  );
}
