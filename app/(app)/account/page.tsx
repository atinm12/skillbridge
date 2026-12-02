import { requireUser } from "@/lib/supabase/server";
import { SetPasswordForm } from "./set-password-form";

export default async function AccountPage() {
  const { user } = await requireUser();

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Account</h1>
      <p className="mt-1 text-slate-600">
        Signed in as <span className="font-medium text-slate-900">{user.email}</span>
      </p>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Password</h2>
        <p className="mt-1 text-sm text-slate-600">
          Set a password to sign in instantly with &ldquo;Use a password&rdquo;, without waiting for an email
          link. You can still use email links too.
        </p>
        <div className="mt-5">
          <SetPasswordForm />
        </div>
      </section>
    </div>
  );
}
