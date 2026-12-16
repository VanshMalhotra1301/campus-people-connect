import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type UserRealtimeEventName =
  | "notification_created"
  | "inbox_update"
  | "request_change";

interface TopicPool {
  channel: RealtimeChannel;
  listeners: Record<UserRealtimeEventName, Set<() => void>>;
  refCount: number;
}

const activePools = new Map<string, TopicPool>();

/**
 * Reference-counted private Realtime channel multiplexer for `user:<userId>`.
 * Prevents multiple mounted views (TopNavbar, Notifications, Messages, MessageRequests)
 * from colliding on the singleton Supabase RealtimeChannel or tearing it down prematurely.
 */
export function subscribeToUserRealtimeEvent(
  userId: string,
  eventName: UserRealtimeEventName,
  callback: () => void,
): () => void {
  const supabase = createSupabaseBrowserClient();
  const topic = `user:${userId}`;

  let pool = activePools.get(topic);
  if (!pool) {
    const listeners: TopicPool["listeners"] = {
      notification_created: new Set(),
      inbox_update: new Set(),
      request_change: new Set(),
    };

    const dispatch = (ev: UserRealtimeEventName) => {
      for (const fn of listeners[ev]) {
        try {
          fn();
        } catch {
          // Isolate listener errors so sibling subscribers continue receiving updates
        }
      }
    };

    const channel = supabase
      .channel(topic, { config: { private: true } })
      .on("broadcast", { event: "notification_created" }, () =>
        dispatch("notification_created"),
      )
      .on("broadcast", { event: "inbox_update" }, () => dispatch("inbox_update"))
      .on("broadcast", { event: "request_change" }, () =>
        dispatch("request_change"),
      )
      .subscribe();

    pool = { channel, listeners, refCount: 0 };
    activePools.set(topic, pool);
  }

  pool.listeners[eventName].add(callback);
  pool.refCount += 1;

  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;

    const current = activePools.get(topic);
    if (!current) return;

    current.listeners[eventName].delete(callback);
    current.refCount = Math.max(0, current.refCount - 1);

    if (current.refCount === 0) {
      activePools.delete(topic);
      void supabase.removeChannel(current.channel);
    }
  };
}
