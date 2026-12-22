"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { validateCreateEventFields } from "../../../supabase/createEventValidation";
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

  const validated = validateCreateEventFields({
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    location: String(formData.get("location") ?? ""),
    eventDateRaw: String(formData.get("starts_at") ?? ""),
  });
  if (!validated.ok) return { ok: false, error: validated.error };
  const { title, description, location, eventDateIso } = validated.value;

  // Events go straight to the campus feed (dashboard lists status='published').
  const row: TablesInsert<"events"> = {
    org_id: org.id,
    title,
    description,
    location: location.length > 0 ? location : null,
    starts_at: eventDateIso,
    status: "published",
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
