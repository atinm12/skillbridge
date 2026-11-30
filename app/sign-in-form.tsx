"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/auth/actions";

export function SignInForm({ linkError }: { linkError: boolean }) {
  const [state, formAction, pending] = useActionState<SignInState, FormData>(signIn, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-left">
        <p className="font-semibold text-emerald-900">Check your inbox</p>
        <p className="mt-1 text-sm text-emerald-800">
          We sent a sign-in link to <span className="font-medium">{state.message}</span>. Open it in
          this browser to continue.
        </p>
      </div>
    );
  }

  const error =
    state.status === "error"
      ? state.message
      : linkError
        ? "That sign-in link is invalid or expired. Request a new one."
        : null;

  return (
    <form action={formAction} className="space-y-3 text-left">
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
          className="w-full flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send magic link"}
        </button>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <p className="text-xs text-slate-500">No password needed. We&apos;ll email you a one-time link.</p>
    </form>
  );
}
