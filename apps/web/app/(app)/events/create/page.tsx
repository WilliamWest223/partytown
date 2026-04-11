import { redirect } from "next/navigation";

import { CreateEventForm } from "@/components/CreateEventForm";
import { createClient } from "@/lib/supabase/server";

export default async function CreateEventPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/dashboard");

  const { data: org } = await supabase
    .from("organizations")
    .select("id")
    .eq("owner_id", user.id)
    .eq("is_verified", true)
    .maybeSingle();

  if (!org) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-lg py-4">
      {/* Header */}
      <div className="mb-10">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs font-bold uppercase tracking-widest text-text-muted">
            Venue Portal
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <div className="mb-4 h-1 w-12 rounded-full bg-accent" />

        <h1 className="text-4xl font-black uppercase tracking-tight text-text">
          New{" "}
          <span className="text-accent">Event</span>
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          Publish a listing for your venue.{" "}
          <span className="text-text">Students will see it on the feed.</span>
        </p>
      </div>

      <CreateEventForm />
    </div>
  );
}
