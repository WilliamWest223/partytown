"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";

import { createEvent, type CreateEventState } from "@/app/actions";

const initial: CreateEventState = { ok: false };

export function CreateEventForm() {
  const [state, formAction, pending] = useActionState(createEvent, initial);
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      router.push("/dashboard");
      router.refresh();
    }
  }, [state.ok, router]);

  return (
    <form
      action={formAction}
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/60"
    >
      {/* Form fields */}
      <div className="space-y-0 divide-y divide-border">
        {/* Title */}
        <div className="px-6 py-5">
          <label
            htmlFor="title"
            className="mb-2 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            Event Title
          </label>
          <input
            id="title"
            name="title"
            required
            disabled={pending}
            placeholder="Friday Night Social"
            className="w-full bg-transparent text-lg font-bold text-text placeholder-text-muted/40 outline-none transition disabled:opacity-60"
          />
        </div>

        {/* Date & time */}
        <div className="px-6 py-5">
          <label
            htmlFor="starts_at"
            className="mb-2 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            Date &amp; Time
          </label>
          <input
            id="starts_at"
            name="starts_at"
            type="datetime-local"
            required
            disabled={pending}
            className="w-full bg-transparent text-sm text-text outline-none transition [color-scheme:dark] disabled:opacity-60"
          />
        </div>

        {/* Location */}
        <div className="px-6 py-5">
          <label
            htmlFor="location"
            className="mb-2 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            Location
          </label>
          <input
            id="location"
            name="location"
            disabled={pending}
            placeholder="123 Greek Row or venue name"
            className="w-full bg-transparent text-sm text-text placeholder-text-muted/40 outline-none transition disabled:opacity-60"
          />
        </div>

        {/* Description */}
        <div className="px-6 py-5">
          <label
            htmlFor="description"
            className="mb-2 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={5}
            disabled={pending}
            placeholder="What to expect, dress code, cover charge, age requirements…"
            className="w-full resize-none bg-transparent text-sm leading-relaxed text-text placeholder-text-muted/40 outline-none transition disabled:opacity-60"
          />
        </div>
      </div>

      {/* Error state */}
      {state.error && (
        <div className="mx-6 mb-2 mt-4 rounded-lg border border-red-900/50 bg-red-950/40 px-4 py-3">
          <p className="text-sm font-medium text-red-300" role="alert">
            {state.error}
          </p>
        </div>
      )}

      {/* Submit */}
      <div className="border-t border-border bg-surface-2 px-6 py-4">
        <button
          type="submit"
          disabled={pending}
          className="relative w-full overflow-hidden rounded-xl bg-accent py-3.5 text-sm font-black uppercase tracking-widest text-white transition hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <span className="flex items-center justify-center gap-2">
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Publishing…
            </span>
          ) : (
            "Publish Event"
          )}
        </button>
        <p className="mt-3 text-center text-xs text-text-muted">
          Your event will be visible to all students on the feed.
        </p>
      </div>
    </form>
  );
}
