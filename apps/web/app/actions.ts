"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { validateCreateEventFields } from "@pt/supabase/createEventValidation";
import { canCreateEvents } from "@pt/supabase/roles";
import type { TablesInsert, UserRole } from "@pt/supabase/types";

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

  const createRole = (profile as { role: UserRole } | null)?.role;
  if (!canCreateEvents(createRole)) {
    return {
      ok: false,
      error: "Only verified venues and admins can create events.",
    };
  }

  const parsed = validateCreateEventFields({
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    location: String(formData.get("location") ?? ""),
    eventDateRaw: String(formData.get("event_date") ?? ""),
  });

  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const row: TablesInsert<"events"> = {
    title: parsed.value.title,
    description: parsed.value.description,
    location: parsed.value.location,
    event_date: parsed.value.eventDateIso,
    created_by: user.id,
  };

  const { error } = await supabase.from("events").insert(row);

  if (error) {
    return {
      ok: false,
      error: "Could not create the event. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/events/create");
  return { ok: true };
}

export type DeleteEventState = {
  ok: boolean;
  error?: string;
};

export async function deleteEvent(eventId: string): Promise<DeleteEventState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in." };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const deleteRole = (profile as { role: UserRole } | null)?.role;
  if (!canCreateEvents(deleteRole)) {
    return { ok: false, error: "You do not have permission to delete events." };
  }

  const { data, error } = await supabase
    .from("events")
    .delete()
    .eq("id", eventId)
    .eq("created_by", user.id)
    .select("id");

  if (error) {
    return {
      ok: false,
      error: "Could not delete the event. Please try again.",
    };
  }

  if (!data?.length) {
    return {
      ok: false,
      error: "Event not found or you do not own this event.",
    };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
