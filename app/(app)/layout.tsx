import { AppHeader } from "@/components/app-header";
import { requireUser } from "@/lib/supabase/server";

/** Shared shell for signed-in pages. requireUser() redirects to "/" if there is no session. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { user } = await requireUser();

  return (
    <>
      <AppHeader email={user.email} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">{children}</main>
    </>
  );
}
