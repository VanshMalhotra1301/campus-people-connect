import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  asRecord,
  asStringArray,
  formatCompactCount,
  formatRelativeLabel,
  getInitials,
} from "@/lib/utilities/formatters";

const mockHandlers = new Map<string, () => void>();
const mockRemoveChannel = vi.fn();
const mockChannelFactory = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    channel: (topic: string, opts: unknown) => {
      mockChannelFactory(topic, opts);
      const api = {
        on: (_type: string, filter: { event: string }, cb: () => void) => {
          mockHandlers.set(filter.event, cb);
          return api;
        },
        subscribe: () => api,
      };
      return api;
    },
    removeChannel: mockRemoveChannel,
  }),
}));

describe("Shared Formatters & Realtime Channel Multiplexer Regression Tests", () => {
  beforeEach(() => {
    mockHandlers.clear();
    mockRemoveChannel.mockClear();
    mockChannelFactory.mockClear();
    vi.resetModules();
  });

  it("multiplexes user Realtime subscriptions safely without premature teardown", async () => {
    const { subscribeToUserRealtimeEvent } = await import(
      "@/lib/supabase/user-realtime"
    );

    const onNotif = vi.fn();
    const onInbox = vi.fn();

    const unsubNotif = subscribeToUserRealtimeEvent(
      "user-1",
      "notification_created",
      onNotif,
    );
    const unsubInbox = subscribeToUserRealtimeEvent(
      "user-1",
      "inbox_update",
      onInbox,
    );

    // Only one singleton channel opened for both concurrent views
    expect(mockChannelFactory).toHaveBeenCalledTimes(1);
    expect(mockChannelFactory).toHaveBeenCalledWith("user:user-1", {
      config: { private: true },
    });

    mockHandlers.get("notification_created")?.();
    mockHandlers.get("inbox_update")?.();
    expect(onNotif).toHaveBeenCalledTimes(1);
    expect(onInbox).toHaveBeenCalledTimes(1);

    // Unmounting Messages view must NOT tear down Navbar notifications listener
    unsubInbox();
    expect(mockRemoveChannel).not.toHaveBeenCalled();

    // Idempotent double cleanup does not drop refcount below remaining listener
    unsubInbox();
    expect(mockRemoveChannel).not.toHaveBeenCalled();

    mockHandlers.get("notification_created")?.();
    expect(onNotif).toHaveBeenCalledTimes(2);

    // Unmounting final listener removes the underlying channel cleanly
    unsubNotif();
    expect(mockRemoveChannel).toHaveBeenCalledTimes(1);
  });

  it("safely normalizes unknown RPC JSON records and strings", () => {
    expect(asRecord({ a: 1 })).toEqual({ a: 1 });
    expect(asRecord([1, 2])).toEqual({});
    expect(asRecord(null)).toEqual({});
    expect(asStringArray(["music", 123, "art"])).toEqual(["music", "art"]);
    expect(asStringArray("not-array")).toEqual([]);
  });

  it("formats compact counts, initials, and relative timestamps deterministically", () => {
    expect(formatCompactCount(950)).toBe("950");
    expect(formatCompactCount(1420)).toBe("1.4k");
    expect(getInitials("Aria Lin")).toBe("AL");
    expect(getInitials("")).toBe("VY");
    expect(formatRelativeLabel("invalid-date")).toBe("");
    expect(formatRelativeLabel(new Date(Date.now() - 15 * 60_000).toISOString())).toBe(
      "15m ago",
    );
  });
});
