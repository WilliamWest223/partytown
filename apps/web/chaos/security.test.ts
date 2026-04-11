/**
 * Hostile / chaos tests: malformed input, boundaries, and auth-role gates.
 * Run: npm run test -- --run chaos
 */
import { describe, expect, it, vi } from "vitest";

import { canCreateEvents } from "@pt/supabase/roles";
import type { UserRole } from "@pt/supabase/types";
import {
  CREATE_EVENT_LIMITS,
  stripUnsafeControlChars,
  validateCreateEventFields,
} from "@pt/supabase/createEventValidation";

const SQLISH =
  "'; DROP TABLE events; --\u0000<script>alert(1)</script><img src=x onerror=alert(1)>";

function longString(n: number): string {
  return "A".repeat(n);
}

describe("validateCreateEventFields (injection & size chaos)", () => {
  it("rejects absurdly long title", () => {
    const r = validateCreateEventFields({
      title: longString(CREATE_EVENT_LIMITS.titleMax + 1),
      description: "",
      location: "",
      eventDateRaw: new Date("2030-01-01T12:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/too long/i);
  });

  it("strips null bytes and still validates", () => {
    const r = validateCreateEventFields({
      title: `ok\u0000`,
      description: "",
      location: "",
      eventDateRaw: new Date("2030-06-01T15:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.title).toBe("ok");
  });

  it("handles SQL/HTML-like payloads without throwing", () => {
    const r = validateCreateEventFields({
      title: "Legit title",
      description: SQLISH,
      location: "Somewhere",
      eventDateRaw: new Date("2030-03-15T18:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(true);
  });

  it("rejects invalid and out-of-range dates", () => {
    const invalid = validateCreateEventFields({
      title: "t",
      description: "",
      location: "",
      eventDateRaw: "not-a-date",
    });
    expect(invalid.ok).toBe(false);

    const tooEarly = validateCreateEventFields({
      title: "t",
      description: "",
      location: "",
      eventDateRaw: new Date("1960-01-01T00:00:00.000Z").toISOString(),
    });
    expect(tooEarly.ok).toBe(false);

    const tooLate = validateCreateEventFields({
      title: "t",
      description: "",
      location: "",
      eventDateRaw: new Date("2150-01-01T00:00:00.000Z").toISOString(),
    });
    expect(tooLate.ok).toBe(false);
  });

  it("stripUnsafeControlChars removes NUL", () => {
    expect(stripUnsafeControlChars("a\u0000b")).toBe("ab");
  });
});

describe("canCreateEvents (role boundary)", () => {
  it("denies student and undefined", () => {
    expect(canCreateEvents("student" as UserRole)).toBe(false);
    expect(canCreateEvents(undefined)).toBe(false);
    expect(canCreateEvents(null)).toBe(false);
  });

  it("allows venue and admin roles", () => {
    expect(canCreateEvents("verified_bar")).toBe(true);
    expect(canCreateEvents("verified_frat")).toBe(true);
    expect(canCreateEvents("admin")).toBe(true);
  });
});

describe("network interruption simulation (client resilience)", () => {
  it("failed fetch rejects without unhandled rejection when caught", async () => {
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

describe("token expiry simulation (async auth guard)", () => {
  it("documents expected pattern: later rejection after await", async () => {
    let token = "valid";
    const useToken = async () => {
      await Promise.resolve();
      if (token === "expired") throw new Error("JWT expired");
      return "ok";
    };
    await expect(useToken()).resolves.toBe("ok");
    token = "expired";
    await expect(useToken()).rejects.toThrow(/JWT expired/);
  });
});

describe("boundary pushing (numeric / date edge cases)", () => {
  it("rejects year before 1970 even with valid ISO shape", () => {
    const r = validateCreateEventFields({
      title: "t",
      description: "",
      location: "l",
      eventDateRaw: new Date("1969-12-31T23:59:59.000Z").toISOString(),
    });
    expect(r.ok).toBe(false);
  });

  it("rejects year after 2100", () => {
    const r = validateCreateEventFields({
      title: "t",
      description: "",
      location: "l",
      eventDateRaw: new Date("2101-01-01T00:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(false);
  });

  it("accepts inclusive year boundaries 1970 and 2100", () => {
    const low = validateCreateEventFields({
      title: "t",
      description: "",
      location: "l",
      eventDateRaw: new Date("1970-01-01T00:00:00.000Z").toISOString(),
    });
    expect(low.ok).toBe(true);

    const high = validateCreateEventFields({
      title: "t",
      description: "",
      location: "l",
      eventDateRaw: new Date("2100-12-31T23:59:59.000Z").toISOString(),
    });
    expect(high.ok).toBe(true);
  });

  it("does not throw on absurd Date input string (NaN path)", () => {
    const r = validateCreateEventFields({
      title: "t",
      description: "",
      location: "l",
      eventDateRaw: "Infinity",
    });
    expect(r.ok).toBe(false);
  });
});

describe("field length chaos (every bounded column)", () => {
  it("rejects location over max", () => {
    const r = validateCreateEventFields({
      title: "Ok",
      description: "",
      location: longString(CREATE_EVENT_LIMITS.locationMax + 1),
      eventDateRaw: new Date("2030-01-01T12:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(false);
  });

  it("allows unicode / emoji when within title byte budget is not enforced — length is JS string length", () => {
    const r = validateCreateEventFields({
      title: "🎉".repeat(100),
      description: "",
      location: "x",
      eventDateRaw: new Date("2030-01-01T12:00:00.000Z").toISOString(),
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.title.length).toBe(200);
  });
});

describe("auth state desync (simulated)", () => {
  it("role fetch failure should not crash consumer if handled", async () => {
    const fetchRole = vi
      .fn()
      .mockRejectedValueOnce(new Error("session missing"));
    let displayed: string | null = null;
    try {
      await fetchRole();
    } catch {
      displayed = "Please sign in again.";
    }
    expect(displayed).toBe("Please sign in again.");
  });
});
