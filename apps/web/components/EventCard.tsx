import type { Tables } from "@pt/supabase/types";

import { DeleteEventButton } from "./DeleteEventButton";

type EventRow = Tables<"events">;

function formatEventWhen(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function EventCard({
  event,
  currentUserId = null,
  canManageEvents = false,
}: {
  event: EventRow;
  currentUserId?: string | null;
  canManageEvents?: boolean;
}) {
  const showDelete =
    Boolean(canManageEvents) &&
    Boolean(currentUserId) &&
    event.created_by === currentUserId;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-black/5 transition hover:border-violet-300/60 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950/60 dark:ring-white/10 dark:hover:border-violet-500/40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent opacity-0 transition group-hover:opacity-100" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {event.title}
          </h2>
          <p className="mt-1 text-sm text-violet-600 dark:text-violet-400">
            {formatEventWhen(event.event_date)}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
          Event
        </span>
      </div>
      {event.location ? (
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            Where:{" "}
          </span>
          {event.location}
        </p>
      ) : null}
      {event.description ? (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {event.description}
        </p>
      ) : null}
      {showDelete ? <DeleteEventButton eventId={event.id} /> : null}
    </article>
  );
}
