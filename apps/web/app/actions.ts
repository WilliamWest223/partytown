"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { canCreateEvents } from "../../../supabase/roles";
import type { TablesInsert } from "../../../supabase/types";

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

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!canCreateEvents(profile?.role)) {
    return {
      ok: false,
      error: "Only verified venues and admins can create events.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const eventDateRaw = String(formData.get("event_date") ?? "").trim();

  if (!title) {
    return { ok: false, error: "Title is required." };
  }
  if (!eventDateRaw) {
    return { ok: false, error: "Date and time is required." };
  }

  const eventDate = new Date(eventDateRaw);
  if (Number.isNaN(eventDate.getTime())) {
    return { ok: false, error: "Invalid date and time." };
  }

  const row: TablesInsert<"events"> = {
    title,
    description: description.length > 0 ? description : null,
    location: location.length > 0 ? location : "",
    event_date: eventDate.toISOString(),
    created_by: user.id,
  };

  const { error } = await supabase.from("events").insert(row);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/events/create");
  return { ok: true };
}
