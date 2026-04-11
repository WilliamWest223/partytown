/**
 * Chaos-style tests for createEvent server action: auth, role gate, insert failures.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { createEvent } from "@/app/actions";

const mockCreateClient = vi.mocked(createClient);

function mockSupabaseChain(overrides: {
  user?: { id: string } | null;
  profile?: { role: string } | null;
  insertError?: { message: string } | null;
}) {
  const auth = {
    getUser: vi.fn().mockResolvedValue({
      data: { user: overrides.user ?? null },
    }),
  };
  const fromUsers = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: overrides.profile ?? null }),
  };
  const fromEvents = {
    insert: vi.fn().mockReturnValue({
      error: overrides.insertError ?? null,
    }),
  };
  const supabase = {
    auth,
    from: vi.fn((table: string) => {
      if (table === "users") return fromUsers;
      if (table === "events") return fromEvents;
      throw new Error(`unexpected table ${table}`);
    }),
  };
  return { supabase, fromEvents };
}

describe("createEvent (server action chaos)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when unauthenticated", async () => {
    mockCreateClient.mockResolvedValue(
      mockSupabaseChain({ user: null }).supabase as never,
    );
    const fd = new FormData();
    fd.set("title", "x");
    fd.set("description", "");
    fd.set("location", "y");
    fd.set("event_date", new Date("2030-01-01T12:00:00.000Z").toISOString());
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/signed in/i);
  });

  it("rejects student role without exposing internals", async () => {
    mockCreateClient.mockResolvedValue(
      mockSupabaseChain({
        user: { id: "u1" },
        profile: { role: "student" },
      }).supabase as never,
    );
    const fd = new FormData();
    fd.set("title", "Party");
    fd.set("description", "");
    fd.set("location", "Campus");
    fd.set("event_date", new Date("2030-06-01T15:00:00.000Z").toISOString());
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/verified venues/i);
    expect(JSON.stringify(r)).not.toMatch(/stack|at \w|Error:/i);
  });

  it("returns generic message on insert failure (no DB error text)", async () => {
    const { supabase } = mockSupabaseChain({
      user: { id: "venue-1" },
      profile: { role: "verified_bar" },
      insertError: { message: "rls violation secret detail" },
    });
    mockCreateClient.mockResolvedValue(supabase as never);
    const fd = new FormData();
    fd.set("title", "Ok title");
    fd.set("description", "");
    fd.set("location", "Here");
    fd.set("event_date", new Date("2031-03-01T18:00:00.000Z").toISOString());
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toBe("Could not create the event. Please try again.");
    expect(r.error).not.toMatch(/rls|violation/i);
  });
});
