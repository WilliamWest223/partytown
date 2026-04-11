"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { TablesInsert } from "../../../supabase/types";

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function login(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?message=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard");
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    redirect(`/signup?message=${encodeURIComponent(error.message)}`);
  }

  // If email confirmation is disabled (local dev or Supabase project setting),
  // a session is returned immediately — redirect straight to the app.
  if (data.session) {
    redirect("/dashboard");
  }

  redirect(
    `/signup?message=${encodeURIComponent("Check your email to confirm your account.")}`,
  );
}

export async function signout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ─── Events ───────────────────────────────────────────────────────────────────

export type CreateEventState = {
  ok: boolean;
  error?: string;
};

export async function createEvent(
  _prev: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to create an event." };
  }

  const { data: org } = await supabase
    .from("organizations")
    .select("id")
    .eq("owner_id", user.id)
    .eq("is_verified", true)
    .maybeSingle();

  if (!org) {
    return {
      ok: false,
      error: "Only verified venue owners can create events.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const startsAtRaw = String(formData.get("starts_at") ?? "").trim();

  if (!title) return { ok: false, error: "Title is required." };
  if (!startsAtRaw) return { ok: false, error: "Date and time is required." };

  const startsAt = new Date(startsAtRaw);
  if (Number.isNaN(startsAt.getTime())) {
    return { ok: false, error: "Invalid date and time." };
  }

  const row: TablesInsert<"events"> = {
    org_id: org.id,
    title,
    description: description.length > 0 ? description : null,
    location: location.length > 0 ? location : null,
    starts_at: startsAt.toISOString(),
  };

  const { error } = await supabase.from("events").insert(row);

  if (error) {
    return {
      ok: false,
      error: "Could not create the event. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

// ─── Messages (stub — org-to-org, full impl pending) ─────────────────────────

export async function sendMessage(_prev: unknown, _formData: FormData) {
  redirect("/messages");
}
