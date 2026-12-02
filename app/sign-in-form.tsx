"use client";

import { useActionState, useState } from "react";
import {
  signIn,
  signInWithPassword,
  type PasswordSignInState,
  type SignInState,
} from "@/app/auth/actions";

type Mode = "link" | "password";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const buttonClass =
  "rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60";

export function SignInForm({ linkError }: { linkError: boolean }) {
  const [mode, setMode] = useState<Mode>("link");
  const [email, setEmail] = useState("");
  const [linkState, linkAction, linkPending] = useActionState<SignInState, FormData>(signIn, { status: "idle" });
  const [pwState, pwAction, pwPending] = useActionState<PasswordSignInState, FormData>(signInWithPassword, {});

  if (mode === "link" && linkState.status === "sent") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-left">
        <p className="font-semibold text-emerald-900">Check your inbox</p>
        <p className="mt-1 text-sm text-emerald-800">
          We sent a sign-in link to <span className="font-medium">{linkState.message}</span>. Open it in
          this browser to continue.
        </p>
      </div>
    );
  }

  const linkErrorMessage =
    linkState.status === "error"
      ? linkState.message
      : linkError
        ? "That sign-in link is invalid or expired. Request a new one."
        : null;

  return (
    <div className="space-y-4 text-left">
      <div role="tablist" aria-label="Sign-in method" className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-medium">
        {(["link", "password"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-3 py-2 transition ${
              mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {m === "link" ? "Email me a link" : "Use a password"}
          </button>
        ))}
      </div>

      {mode === "link" ? (
        <form action={linkAction} className="space-y-3">
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@andrew.cmu.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputClass} flex-1`}
            />
            <button type="submit" disabled={linkPending} className={buttonClass}>
              {linkPending ? "Sending…" : "Send magic link"}
            </button>
          </div>
          {linkErrorMessage && <p className="text-sm text-rose-600">{linkErrorMessage}</p>}
          <p className="text-xs text-slate-500">No password needed. We&apos;ll email you a one-time link.</p>
        </form>
      ) : (
        <form action={pwAction} className="space-y-3">
          <div>
            <label htmlFor="pw-email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="pw-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@andrew.cmu.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputClass} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className={`${inputClass} mt-1.5`}
            />
          </div>
          <button type="submit" disabled={pwPending} className={`${buttonClass} w-full`}>
            {pwPending ? "Signing in…" : "Sign in"}
          </button>
          {pwState.error && <p className="text-sm text-rose-600">{pwState.error}</p>}
          <p className="text-xs text-slate-500">
            First time? Sign in with an email link once, then set a password on your Account page.
          </p>
        </form>
      )}
    </div>
  );
}
