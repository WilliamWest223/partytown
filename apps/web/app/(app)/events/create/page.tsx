import { redirect } from "next/navigation";

import { CreateEventForm } from "@/components/CreateEventForm";
import { createClient } from "@/lib/supabase/server";
import { canCreateEvents } from "../../../../../../supabase/roles";

export default async function CreateEventPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/dashboard");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!canCreateEvents(profile?.role)) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          New event
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Publish a listing for your venue. Students will see it on the feed.
        </p>
      </div>
      <CreateEventForm />
    </div>
  );
}
