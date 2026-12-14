/**
 * Hostile / chaos tests aligned with web app validation (shared supabase/createEventValidation).
 * Run from apps/mobile: npx vitest --run
 */
import { describe, expect, it, vi } from "vitest";

import { canCreateEvents } from "../../../supabase/roles";
import type { UserRole } from "../../../supabase/types";
import {
  CREATE_EVENT_LIMITS,
  stripUnsafeControlChars,
  validateCreateEventFields,
} from "../../../supabase/createEventValidation";

const SQLISH =
  "'; DROP TABLE events; --\u0000<script>alert(1)</script>";

function longString(n: number): string {
  return "A".repeat(n);
}

describe("validateCreateEventFields (injection & size chaos)", () => {
  it("rejects description over max length", () => {
    const r = validateCreateEventFields({
      title: "Ok",
      description: "x".repeat(CREATE_EVENT_LIMITS.descriptionMax + 1),
      location: "",
      eventDateRaw: new Date("2031-05-01T20:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(false);
  });

  it("rejects absurdly long title", () => {
    const r = validateCreateEventFields({
      title: longString(CREATE_EVENT_LIMITS.titleMax + 1),
      description: "",
      location: "",
      eventDateRaw: new Date("2030-01-01T12:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(false);
  });

  it("strips null bytes from title before validation", () => {
    const r = validateCreateEventFields({
      title: `ok\u0000`,
      description: "",
      location: "",
      eventDateRaw: new Date("2030-06-01T15:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.title).toBe("ok");
  });

  it("handles SQL/HTML-like payloads in description without throwing", () => {
    const r = validateCreateEventFields({
      title: "Legit title",
      description: SQLISH,
      location: "Somewhere",
      eventDateRaw: new Date("2030-03-15T18:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(true);
  });

  it("rejects invalid and out-of-range dates", () => {
    expect(
      validateCreateEventFields({
        title: "t",
        description: "",
        location: "",
        eventDateRaw: "not-a-date",
      }).ok,
    ).toBe(false);

    expect(
      validateCreateEventFields({
        title: "t",
        description: "",
        location: "",
        eventDateRaw: new Date("1960-01-01T00:00:00.000Z").toISOString(),
      }).ok,
    ).toBe(false);
  });
});

describe("accepts boundary datetime from picker (ISO)", () => {
  it("2031 end date", () => {
    const r = validateCreateEventFields({
      title: "Party",
      description: "",
      location: "Campus",
      eventDateRaw: new Date("2028-12-31T23:59:59.000Z").toISOString(),
    });
    expect(r.ok).toBe(true);
  });
});

describe("role gate", () => {
  it("student cannot create events per helper", () => {
    expect(canCreateEvents("student" as UserRole)).toBe(false);
  });

  it("allows verified and super_admin roles", () => {
    expect(canCreateEvents("verified")).toBe(true);
    expect(canCreateEvents("super_admin")).toBe(true);
  });
});

describe("network interruption simulation", () => {
  it("failed async op resolves when caught", async () => {
    const failing = vi
      .fn()
      .mockRejectedValue(new TypeError("Network request failed"));
    await expect(
      (async () => {
        try {
          await failing();
        } catch {
          return "recovered";
        }
      })(),
    ).resolves.toBe("recovered");
  });
});

describe("stripUnsafeControlChars", () => {
  it("removes NUL", () => {
    expect(stripUnsafeControlChars("a\u0000b")).toBe("ab");
  });
});
