/**
 * Shared create-event input validation for web and mobile clients.
 * Keep in sync with RLS / column limits in supabase/schema.sql.
 */

export const CREATE_EVENT_LIMITS = {
  titleMax: 500,
  descriptionMax: 10_000,
  locationMax: 500,
  /** Inclusive calendar year bounds for event_date (UTC). */
  yearMin: 1970,
  yearMax: 2100,
} as const;

export type ValidatedCreateEventFields = {
  title: string;
  description: string | null;
  location: string;
  eventDateIso: string;
};

/** Remove null bytes and other problematic control chars from user text. */
export function stripUnsafeControlChars(s: string): string {
  return s.replace(/\u0000/g, "");
}

/**
 * Parse and validate fields for a new event row.
 * `eventDateRaw` should be an ISO string (e.g. from Date.toISOString()) or datetime-local value.
 */
export function validateCreateEventFields(input: {
  title: string;
  description: string;
  location: string;
  eventDateRaw: string;
}):
  | { ok: true; value: ValidatedCreateEventFields }
  | { ok: false; error: string } {
  const title = stripUnsafeControlChars(input.title.trim());
  const descriptionRaw = stripUnsafeControlChars(input.description.trim());
  const location = stripUnsafeControlChars(input.location.trim());
  const eventDateRaw = input.eventDateRaw.trim();

  if (title.length === 0) {
    return { ok: false, error: "Title is required." };
  }
  if (title.length > CREATE_EVENT_LIMITS.titleMax) {
    return { ok: false, error: "Title is too long." };
  }
  if (descriptionRaw.length > CREATE_EVENT_LIMITS.descriptionMax) {
    return { ok: false, error: "Description is too long." };
  }
  if (location.length > CREATE_EVENT_LIMITS.locationMax) {
    return { ok: false, error: "Location is too long." };
  }
  if (eventDateRaw.length === 0) {
    return { ok: false, error: "Date and time is required." };
  }

  const eventDate = new Date(eventDateRaw);
  if (Number.isNaN(eventDate.getTime())) {
    return { ok: false, error: "Invalid date and time." };
  }

  const y = eventDate.getUTCFullYear();
  if (
    y < CREATE_EVENT_LIMITS.yearMin ||
    y > CREATE_EVENT_LIMITS.yearMax
  ) {
    return { ok: false, error: "Date is out of supported range." };
  }

  return {
    ok: true,
    value: {
      title,
      description: descriptionRaw.length > 0 ? descriptionRaw : null,
      location,
      eventDateIso: eventDate.toISOString(),
    },
  };
}
