"use server";

import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { requireUser } from "@/lib/supabase/server";

export type SetPasswordState = { status?: "saved" | "error"; message?: string };

/** Sets or changes the signed-in student's password so they can sign in without an email link. */
export async function setPassword(_prev: SetPasswordState, formData: FormData): Promise<SetPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { status: "error", message: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (password !== confirm) return { status: "error", message: "The passwords don't match." };

  const { supabase } = await requireUser();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    console.error("Setting password failed:", error.code ?? error.message);
    if (error.code === "same_password") return { status: "error", message: "That's already your password." };
    if (error.code === "weak_password") {
      return { status: "error", message: "That password is too weak. Try a longer one with a mix of characters." };
    }
    if (error.code === "reauthentication_needed") {
      return { status: "error", message: "For security, sign out and sign back in with an email link, then try again." };
    }
    return { status: "error", message: "Couldn't save your password. Please try again." };
  }

  return { status: "saved", message: "Password saved. Next time, choose “Use a password” on the sign-in page." };
}
