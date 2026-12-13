import { describe, expect, it } from "vitest";

import { DEFAULT_REDIRECT_PATH, safeNextPath } from "./safeRedirect";

describe("safeNextPath", () => {
  it("allows same-origin relative paths", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/events/123?tab=info#top")).toBe("/events/123?tab=info#top");
  });

  it("defaults when missing or empty", () => {
    expect(safeNextPath(null)).toBe(DEFAULT_REDIRECT_PATH);
    expect(safeNextPath(undefined)).toBe(DEFAULT_REDIRECT_PATH);
    expect(safeNextPath("")).toBe(DEFAULT_REDIRECT_PATH);
  });

  it.each([
    "https://evil.example",
    "http://evil.example/dashboard",
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/foo\\..\\\\evil.example",
    "javascript:alert(1)",
    "evil.example",
    "dashboard",
  ])("rejects %j", (input) => {
    expect(safeNextPath(input)).toBe(DEFAULT_REDIRECT_PATH);
  });

  it("never resolves off-origin", () => {
    const origin = "https://partytown.test";
    for (const input of ["//evil.example", "/\\evil.example", "/ok"]) {
      expect(new URL(safeNextPath(input), origin).origin).toBe(origin);
    }
  });
});
