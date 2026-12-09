import type { NotificationItem, Paginated, ReadAllResponse, UnreadCount } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { NotificationListParams } from "./keys";

export async function listNotifications(params: NotificationListParams): Promise<Paginated<NotificationItem>> {
  const { data } = await http.get<Paginated<NotificationItem>>("/notifications", {
    params: { page: params.page, pageSize: params.pageSize, ...(params.unread ? { unread: "true" } : {}) },
  });
  return data;
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await http.get<UnreadCount>("/notifications/unread-count");
  return data.count;
}

export async function markNotificationRead(id: string): Promise<NotificationItem> {
  const { data } = await http.patch<NotificationItem>(`/notifications/${id}/read`);
  return data;
}

export async function markAllNotificationsRead(): Promise<number> {
  const { data } = await http.patch<ReadAllResponse>("/notifications/read-all");
  return data.updated;
}
