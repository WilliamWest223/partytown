"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { deleteEvent } from "@/app/actions";

export function DeleteEventButton({ eventId }: { eventId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onDelete() {
    if (!confirm("Delete this event? This cannot be undone.")) {
      return;
    }
    setError(null);
    setPending(true);
    const r = await deleteEvent(eventId);
    setPending(false);
    if (!r.ok) {
      setError(r.error ?? "Could not delete.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-col items-end gap-1">
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => void onDelete()}
        disabled={pending}
        className="text-xs font-medium text-red-600 underline-offset-2 hover:underline disabled:opacity-60 dark:text-red-400"
      >
        {pending ? "Deleting…" : "Delete event"}
      </button>
    </div>
  );
}
