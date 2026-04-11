import Link from "next/link";

import { signout } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";

export default async function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let canCreate = false;
  if (user) {
    const { data: org } = await supabase
      .from("organizations")
      .select("id")
      .eq("owner_id", user.id)
      .eq("is_verified", true)
      .maybeSingle();
    canCreate = !!org;
  }

  return (
    <div className="min-h-full bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-6 px-4">
          {/* Logo */}
          <Link
            href="/dashboard"
            className="group flex items-center gap-3 focus-visible:outline-none"
          >
            {/* Red pip */}
            <span className="block h-5 w-1 rounded-full bg-accent transition-all duration-200 group-hover:h-7" />
            <span className="text-xl font-black tracking-[-0.04em] text-text">
              PARTY<span className="text-accent">TOWN</span>
            </span>
          </Link>

          {/* Nav */}
          <nav className="flex items-center gap-2 text-sm font-medium">
            <Link
              href="/dashboard"
              className="rounded-md px-3 py-1.5 text-text-muted transition-colors duration-150 hover:bg-surface hover:text-text"
            >
              Feed
            </Link>

            {canCreate && (
              <Link
                href="/events/create"
                className="rounded-md bg-accent px-4 py-1.5 font-bold text-white transition-colors duration-150 hover:bg-accent-hover"
              >
                + Create
              </Link>
            )}

            {user && (
              <form action={signout}>
                <button
                  type="submit"
                  className="rounded-md border border-border px-3 py-1.5 text-text-muted transition-colors duration-150 hover:border-text/30 hover:text-text"
                >
                  Sign out
                </button>
              </form>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
    </div>
  );
}
