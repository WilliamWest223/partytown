import Link from "next/link";

import { EventCard } from "@/components/EventCard";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "../../../../../supabase/types";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("starts_at", { ascending: true });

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

  const currentUserId = user?.id ?? null;

  if (error) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-6">
        <p className="font-bold text-red-200">Could not load events</p>
        <p className="mt-1 text-sm text-red-300/70">{error.message}</p>
      </div>
    );
  }

  const list = (events ?? []) as Tables<"events">[];

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          {/* Eyebrow */}
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Live &mdash; {list.length} upcoming
          </p>
          <h1 className="text-4xl font-black leading-none tracking-[-0.04em] text-text">
            WHAT&rsquo;S ON
          </h1>
          <p className="pt-1 text-sm text-text-muted">
            Soonest first &middot; All venues on campus
          </p>
        </div>

        {canCreate && (
          <Link
            href="/events/create"
            className="shrink-0 rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-accent-hover"
          >
            + Post event
          </Link>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Content */}
      {list.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {list.map((event, index) => (
            <li key={event.id} className="py-1 first:pt-0 last:pb-0">
              <EventCard event={event} index={index} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      {/* Large decorative number */}
      <div
        className="mb-6 font-black text-[7rem] leading-none tracking-[-0.05em] text-border select-none"
        aria-hidden="true"
      >
        00
      </div>
      <p className="text-xl font-black tracking-[-0.02em] text-text">
        Nothing yet.
      </p>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-text-muted">
        When venues post events, they&rsquo;ll show up here — soonest first.
      </p>
      {/* Decorative accent line */}
      <div className="mt-8 h-px w-16 bg-accent" />
    </div>
  );
}
