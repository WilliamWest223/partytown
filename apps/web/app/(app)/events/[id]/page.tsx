import Link from "next/link";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase
    .from("events")
    .select("*, organizations(name, org_type)")
    .eq("id", id)
    .single();

  if (!event) notFound();

  const formatted = new Date(event.starts_at).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const org = event.organizations as {
    name: string;
    org_type: string;
  } | null;

  return (
    <div className="mx-auto max-w-2xl py-4">
      {/* Back nav */}
      <Link
        href="/dashboard"
        className="group mb-10 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-text-muted transition hover:text-text"
      >
        <span className="transition-transform group-hover:-translate-x-0.5">←</span>
        Back to Feed
      </Link>

      {/* Hero section */}
      <div className="mb-8">
        <div className="mb-5 h-1 w-12 rounded-full bg-accent" />
        <h1 className="text-5xl font-black uppercase leading-[1.05] tracking-tight text-text sm:text-6xl">
          {event.title}
        </h1>
      </div>

      {/* Meta pills */}
      <div className="mb-10 flex flex-wrap gap-2.5">
        {/* Date — accent treatment */}
        <div className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2">
          <span className="text-accent" aria-hidden>◆</span>
          <span className="text-sm font-semibold text-accent">{formatted}</span>
        </div>

        {event.location && (
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2">
            <span className="text-xs text-text-muted" aria-hidden>📍</span>
            <span className="text-sm text-text-muted">{event.location}</span>
          </div>
        )}

        {org && (
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2">
            <span className="text-sm capitalize text-text-muted">
              <span className="font-semibold text-text">{org.name}</span>
              <span className="mx-1.5 text-border">·</span>
              <span className="uppercase tracking-wider">{org.org_type}</span>
            </span>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="mb-8 h-px w-full bg-border" />

      {/* Description */}
      {event.description ? (
        <div className="rounded-2xl border border-border bg-surface p-8">
          <p className="mb-4 text-xs font-bold uppercase tracking-widest text-text-muted">
            About This Event
          </p>
          <p className="whitespace-pre-wrap text-base leading-relaxed text-text">
            {event.description}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface px-8 py-10 text-center">
          <p className="text-sm text-text-muted">No additional details provided.</p>
        </div>
      )}
    </div>
  );
}
