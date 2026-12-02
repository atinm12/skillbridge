"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { status: "idle" | "sent" | "error"; message?: string };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: "error", message: "Enter a valid email address." };
  }

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    console.error("Magic link request failed:", error);
    const message =
      error.status === 429
        ? "Too many sign-in emails were sent recently. Wait a few minutes and try again."
        : "We couldn't send a sign-in link. Check the email address and try again.";
    return { status: "error", message };
  }
  return { status: "sent", message: email };
}

export type PasswordSignInState = { error?: string };

/** Instant sign-in for students who have set a password on the Account page. */
export async function signInWithPassword(_prev: PasswordSignInState, formData: FormData): Promise<PasswordSignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!password) return { error: "Enter your password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    console.error("Password sign-in failed:", error.code ?? error.message);
    if (error.code === "invalid_credentials") {
      return {
        error:
          "Wrong email or password. If you've only used email links so far, sign in with a link once and set a password on your Account page.",
      };
    }
    if (error.code === "email_not_confirmed") return { error: "Confirm your email address first, then try again." };
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again." };
    return { error: "We couldn't sign you in. Please try again." };
  }

  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
