import Link from "next/link";

import type { Tables } from "../../../supabase/types";

type EventRow = Tables<"events">;

function formatDate(iso: string) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

function formatTime(iso: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function isTonight(iso: string) {
  const event = new Date(iso);
  const now = new Date();
  return (
    event.getFullYear() === now.getFullYear() &&
    event.getMonth() === now.getMonth() &&
    event.getDate() === now.getDate()
  );
}

function isTomorrow(iso: string) {
  const event = new Date(iso);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return (
    event.getFullYear() === tomorrow.getFullYear() &&
    event.getMonth() === tomorrow.getMonth() &&
    event.getDate() === tomorrow.getDate()
  );
}

function getWhenLabel(iso: string): string {
  if (isTonight(iso)) return "Tonight";
  if (isTomorrow(iso)) return "Tomorrow";
  return formatDate(iso);
}

export function EventCard({
  event,
  index,
}: {
  event: EventRow;
  index?: number;
}) {
  const tonight = isTonight(event.starts_at);

  return (
    <Link href={`/events/${event.id}`} className="group block py-4">
      <article className="relative flex items-start gap-5">
        {/* Left accent bar — thickens and brightens on hover */}
        <div className="relative flex flex-col items-center pt-0.5 select-none">
          <div className="h-full w-0.5 rounded-full bg-border transition-all duration-200 group-hover:bg-accent group-hover:w-[3px]" />
        </div>

        {/* Card body */}
        <div className="min-w-0 flex-1">
          {/* Top row: date label + time */}
          <div className="flex items-center gap-2.5 mb-2">
            <span
              className={[
                "font-mono text-[11px] font-semibold uppercase tracking-[0.15em]",
                tonight ? "text-accent" : "text-text-muted",
              ].join(" ")}
            >
              {getWhenLabel(event.starts_at)}
            </span>
            <span className="text-border select-none">&middot;</span>
            <span className="font-mono text-[11px] font-semibold tracking-wide text-text-muted">
              {formatTime(event.starts_at)}
            </span>
            {tonight && (
              <span className="rounded-full bg-accent/10 border border-accent/30 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
                Tonight
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className="text-xl font-black leading-tight tracking-[-0.03em] text-text transition-colors duration-150 group-hover:text-accent">
            {event.title}
          </h2>

          {/* Location + description row */}
          <div className="mt-2 flex flex-col gap-1">
            {event.location && (
              <p className="flex items-center gap-1.5 text-sm text-text-muted">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-text-muted/60"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                  />
                </svg>
                <span className="font-medium text-text/80">{event.location}</span>
              </p>
            )}
            {event.description && (
              <p className="line-clamp-2 text-sm leading-relaxed text-text-muted">
                {event.description}
              </p>
            )}
          </div>

          {/* Tags */}
          {event.tags && event.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-sm border border-border bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right: index number (decorative) */}
        {index !== undefined && (
          <div
            className="shrink-0 pt-0.5 font-mono text-2xl font-black leading-none tracking-tight text-border transition-colors duration-200 group-hover:text-accent/30 select-none"
            aria-hidden="true"
          >
            {String(index + 1).padStart(2, "0")}
          </div>
        )}
      </article>
    </Link>
  );
}
