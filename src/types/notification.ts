export type NotificationType = "like" | "match" | "confession" | "event" | "community";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  createdAtLabel: string;
  isRead: boolean;
  href: string;
}
