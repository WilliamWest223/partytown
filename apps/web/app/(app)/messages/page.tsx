import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: org } = await supabase
    .from("organizations")
    .select("id, name")
    .eq("owner_id", user.id)
    .eq("is_verified", true)
    .maybeSingle();

  if (!org) redirect("/dashboard");

  const { data: conversations } = await supabase
    .from("conversations")
    .select("id, participant_a, participant_b, created_at")
    .or(`participant_a.eq.${org.id},participant_b.eq.${org.id}`)
    .order("created_at", { ascending: false });

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6 h-1 w-8 rounded-full bg-accent" />
      <h1 className="mb-2 text-4xl font-black tracking-tight text-text">
        MESS<span className="text-accent">AGES</span>
      </h1>
      <p className="mb-8 text-sm text-text-muted">
        Direct messages between verified venues — {org.name}
      </p>

      {!conversations || conversations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="font-black text-text">NO CONVERSATIONS YET</p>
          <p className="mt-2 text-sm text-text-muted">
            Start a conversation with another verified venue to begin messaging.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {conversations.map((conv) => {
            const otherId =
              conv.participant_a === org.id
                ? conv.participant_b
                : conv.participant_a;
            return (
              <div
                key={conv.id}
                className="rounded-xl border border-border bg-surface p-4"
              >
                <p className="text-xs text-text-muted">
                  Conversation with org {otherId}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
