import Link from "next/link";

import { EventCard } from "@/components/EventCard";
import { createClient } from "@/lib/supabase/server";
import { canCreateEvents } from "@pt/supabase/roles";
import type { Tables, UserRole } from "@pt/supabase/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .order("event_date", { ascending: true });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let canCreate = false;
  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const role = (profile as { role: UserRole } | null)?.role;
    canCreate = canCreateEvents(role);
  }

  const currentUserId = user?.id ?? null;

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
        <p className="font-medium">Could not load events</p>
        <p className="mt-1 text-sm opacity-90">
          Something went wrong loading the feed. Please refresh and try again.
        </p>
      </div>
    );
  }

  const list = (events ?? []) as Tables<"events">[];

  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white/60 px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          No events yet
        </p>
        <p className="mt-2 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
          When venues publish parties and gatherings, they will show up here in
          order by date.
        </p>
        {canCreate ? (
          <Link
            href="/events/create"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-violet-500"
          >
            Create an event
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Campus feed
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Upcoming events, soonest first.
        </p>
      </div>
      <ul className="flex flex-col gap-4">
        {list.map((event) => (
          <li key={event.id}>
            <EventCard
              event={event}
              currentUserId={currentUserId}
              canManageEvents={canCreate}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
