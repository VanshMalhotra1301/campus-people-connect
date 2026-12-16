import { describe, expect, it } from "vitest";
import { resolvePostAuthDestination } from "@/lib/utilities/auth-redirect";

describe("resolvePostAuthDestination", () => {
  it("defaults to /home when nextPath is missing or invalid", () => {
    expect(resolvePostAuthDestination()).toBe("/home");
    expect(resolvePostAuthDestination(null)).toBe("/home");
    expect(resolvePostAuthDestination("")).toBe("/home");
    expect(resolvePostAuthDestination("   ")).toBe("/home");
  });

  it("blocks open redirects and auth loops", () => {
    expect(resolvePostAuthDestination("//evil.com")).toBe("/home");
    expect(resolvePostAuthDestination("/\\evil.com")).toBe("/home");
    expect(resolvePostAuthDestination("https://evil.com")).toBe("/home");
    expect(resolvePostAuthDestination("/login")).toBe("/home");
    expect(resolvePostAuthDestination("/login?next=/home")).toBe("/home");
    expect(resolvePostAuthDestination("/signup")).toBe("/home");
    expect(resolvePostAuthDestination("/forgot-password")).toBe("/home");
  });

  it("preserves safe in-app protected destinations", () => {
    expect(resolvePostAuthDestination("/home")).toBe("/home");
    expect(resolvePostAuthDestination("/discover")).toBe("/discover");
    expect(resolvePostAuthDestination("/messages?tab=unread")).toBe(
      "/messages?tab=unread",
    );
  });
});
