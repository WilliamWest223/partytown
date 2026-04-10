"use client";

import { useActionState, useEffect } from "react";

import { createEvent, type CreateEventState } from "@/app/actions";

const initial: CreateEventState = { ok: false };

export function CreateEventForm() {
  const [state, formAction, pending] = useActionState(createEvent, initial);

  useEffect(() => {
    if (state.ok) {
      window.location.assign("/dashboard");
    }
  }, [state.ok]);

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-zinc-200/80 bg-white/90 p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950/60"
    >
      <div className="space-y-2">
        <label
          htmlFor="title"
          className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          disabled={pending}
          placeholder="Friday night social"
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none ring-violet-500/30 transition focus:border-violet-500 focus:ring-4 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="event_date"
          className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          Date &amp; time
        </label>
        <input
          id="event_date"
          name="event_date"
          type="datetime-local"
          required
          disabled={pending}
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none ring-violet-500/30 transition focus:border-violet-500 focus:ring-4 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="location"
          className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          Location
        </label>
        <input
          id="location"
          name="location"
          disabled={pending}
          placeholder="123 Greek Row or venue name"
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none ring-violet-500/30 transition focus:border-violet-500 focus:ring-4 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="description"
          className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          disabled={pending}
          placeholder="What to expect, dress code, cover, etc."
          className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none ring-violet-500/30 transition focus:border-violet-500 focus:ring-4 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      {state.error ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Publishing…" : "Publish event"}
      </button>
    </form>
  );
}
