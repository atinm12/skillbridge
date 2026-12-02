import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { NavLinks } from "./nav-links";

export function AppHeader({ email }: { email?: string }) {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-sm text-white">S</span>
          SkillBridge
        </Link>
        <div className="flex items-center gap-2">
          <NavLinks />
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />
          {email && (
            <Link
              href="/account"
              title="Account settings"
              className="hidden rounded-lg px-2 py-1.5 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 md:inline"
            >
              {email}
            </Link>
          )}
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
