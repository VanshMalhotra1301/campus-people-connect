import { getActiveBackendMode } from "@/lib/config/env";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { supabaseSocialRepository } from "@/repositories/social/supabase-social.repository";
import { MOCK_NOTIFICATIONS } from "@/mock-data";
import type {
  NotificationCategory,
  NotificationCentreOverview,
  NotificationItem,
  NotificationPreferenceSettings,
} from "@/types";

const isSupabaseBackend = () => getActiveBackendMode() === "supabase";

function mapCategoryType(
  rawType: string,
  category: NotificationCategory,
): NotificationItem["type"] {
  if (
    rawType === "mutual_match" ||
    rawType === "secret_reveal" ||
    rawType === "blind_reveal"
  ) {
    return "match";
  }
  if (rawType === "compliment_received" || rawType === "like") return "like";
  if (rawType === "confession") return "confession";
  if (rawType === "event") return "event";
  if (category === "dating") return "match";
  return "community";
}

export const notificationService = {
  async listForUser(userId: string | null): Promise<NotificationItem[]> {
    if (!isSupabaseBackend() || !userId) {
      return MOCK_NOTIFICATIONS;
    }

    const overview = await supabaseSocialRepository.getNotificationsCentre(
      "all",
      false,
      20,
    );
    return overview.items.map((item) => ({
      id: item.id,
      type: mapCategoryType(item.type, item.category),
      title: item.title,
      description: item.description,
      createdAtLabel: formatRelativeLabel(item.createdAt),
      isRead: item.isRead,
      href: item.href,
    }));
  },

  async getCentreOverview(
    userId: string | null,
    category: "all" | NotificationCategory = "all",
    unreadOnly = false,
  ): Promise<NotificationCentreOverview> {
    if (!isSupabaseBackend() || !userId) {
      return {
        unreadCount: MOCK_NOTIFICATIONS.filter((n) => !n.isRead).length,
        items: [],
        preferences: {
          likesEnabled: true,
          commentsEnabled: true,
          followersEnabled: true,
          matchesEnabled: true,
          messagesEnabled: true,
          storiesEnabled: true,
          communitiesEnabled: true,
          eventsEnabled: true,
        },
      };
    }

    return supabaseSocialRepository.getNotificationsCentre(
      category,
      unreadOnly,
      50,
    );
  },

  async markRead(notificationId: string): Promise<void> {
    if (!isSupabaseBackend()) return;
    await supabaseSocialRepository.markNotificationRead(notificationId);
  },

  async markAllRead(category: "all" | NotificationCategory = "all"): Promise<number> {
    if (!isSupabaseBackend()) return 0;
    return supabaseSocialRepository.markAllNotificationsRead(category);
  },

  async deleteNotification(notificationId: string): Promise<void> {
    if (!isSupabaseBackend()) return;
    await supabaseSocialRepository.deleteNotification(notificationId);
  },

  async updatePreferences(
    patch: Partial<NotificationPreferenceSettings>,
  ): Promise<NotificationPreferenceSettings> {
    return supabaseSocialRepository.syncNotificationPreferences(patch);
  },

  subscribeRealtime(userId: string, onSignal: () => void): () => void {
    if (!isSupabaseBackend()) return () => {};
    return supabaseSocialRepository.subscribeToUserNotifications(userId, onSignal);
  },
};
