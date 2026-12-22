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
  org?: { id: string } | null;
  insertError?: { message: string } | null;
}) {
  const auth = {
    getUser: vi.fn().mockResolvedValue({
      data: { user: overrides.user ?? null },
    }),
  };
  // createEvent gates on owning a verified organization (mirrors RLS events_insert_verified_owner)
  const fromOrganizations = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: overrides.org ?? null }),
  };
  const fromEvents = {
    insert: vi.fn().mockReturnValue({
      error: overrides.insertError ?? null,
    }),
  };
  const supabase = {
    auth,
    from: vi.fn((table: string) => {
      if (table === "organizations") return fromOrganizations;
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
    fd.set("starts_at", new Date("2030-01-01T12:00:00.000Z").toISOString());
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/signed in/i);
  });

  it("rejects users without a verified org, without exposing internals", async () => {
    mockCreateClient.mockResolvedValue(
      mockSupabaseChain({
        user: { id: "u1" },
        org: null,
      }).supabase as never,
    );
    const fd = new FormData();
    fd.set("title", "Party");
    fd.set("description", "");
    fd.set("location", "Campus");
    fd.set("starts_at", new Date("2030-06-01T15:00:00.000Z").toISOString());
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/verified venue owners/i);
    expect(JSON.stringify(r)).not.toMatch(/stack|at \w|Error:/i);
  });

  it("returns generic message on insert failure (no DB error text)", async () => {
    const { supabase } = mockSupabaseChain({
      user: { id: "venue-1" },
      org: { id: "org-1" },
      insertError: { message: "rls violation secret detail" },
    });
    mockCreateClient.mockResolvedValue(supabase as never);
    const fd = new FormData();
    fd.set("title", "Ok title");
    fd.set("description", "");
    fd.set("location", "Here");
    fd.set("starts_at", new Date("2031-03-01T18:00:00.000Z").toISOString());
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toBe("Could not create the event. Please try again.");
    expect(r.error).not.toMatch(/rls|violation/i);
  });

  it("inserts a published event so it reaches the feed", async () => {
    const { supabase, fromEvents } = mockSupabaseChain({
      user: { id: "venue-1" },
      org: { id: "org-1" },
    });
    mockCreateClient.mockResolvedValue(supabase as never);
    const fd = new FormData();
    fd.set("title", "  Friday Social  ");
    fd.set("description", "");
    fd.set("location", "");
    fd.set("starts_at", "2031-03-01T18:00:00.000Z");
    const r = await createEvent({ ok: false }, fd);
    expect(r).toEqual({ ok: true });
    expect(fromEvents.insert).toHaveBeenCalledWith({
      org_id: "org-1",
      title: "Friday Social",
      description: null,
      location: null,
      starts_at: "2031-03-01T18:00:00.000Z",
      status: "published",
    });
  });

  it("rejects over-long titles via the shared validator", async () => {
    const { supabase, fromEvents } = mockSupabaseChain({
      user: { id: "venue-1" },
      org: { id: "org-1" },
    });
    mockCreateClient.mockResolvedValue(supabase as never);
    const fd = new FormData();
    fd.set("title", "A".repeat(501));
    fd.set("starts_at", "2031-03-01T18:00:00.000Z");
    const r = await createEvent({ ok: false }, fd);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/too long/i);
    expect(fromEvents.insert).not.toHaveBeenCalled();
  });
});
