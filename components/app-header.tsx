import Link from "next/link";
import { signOut } from "@/app/auth/actions";

export function AppHeader({ email }: { email?: string }) {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">
            S
          </span>
          SkillBridge
        </Link>
        <div className="flex items-center gap-4 text-sm">
          {email && <span className="hidden text-slate-500 sm:inline">{email}</span>}
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
