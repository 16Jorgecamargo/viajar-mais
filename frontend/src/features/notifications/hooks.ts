"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { NotificationItem, Paginated } from "@viajar/contracts";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { useNotificationsStore } from "@/stores/notifications";
import { useSessionStore } from "@/stores/session";
import * as notificationsApi from "./api";
import { notificationKeys, type NotificationListParams } from "./keys";
import { showNativeNotification, subscribeToPushTopic, toAppPath } from "./push";
import { notificationsHrefFor } from "@/lib/area";

const UNREAD_POLL_MS = 30_000;

export function useNotificationsQuery(params: NotificationListParams) {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => notificationsApi.listNotifications(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}

export function useUnreadCountSync() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  const setUnreadCount = useNotificationsStore((state) => state.setUnreadCount);
  const reset = useNotificationsStore((state) => state.reset);
  const query = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: notificationsApi.fetchUnreadCount,
    enabled: authenticated,
    refetchInterval: UNREAD_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: "always",
    staleTime: 10_000,
  });
  useEffect(() => {
    if (!authenticated) reset();
    else if (typeof query.data === "number") setUnreadCount(query.data);
  }, [authenticated, query.data, reset, setUnreadCount]);
}

function patchListsAsRead(queryClient: QueryClient, predicate: (item: NotificationItem) => boolean, readAt: string) {
  queryClient.setQueriesData<Paginated<NotificationItem>>({ queryKey: notificationKeys.lists() }, (page) => {
    if (!page) return page;
    return { ...page, data: page.data.map((item) => (predicate(item) && !item.readAt ? { ...item, readAt } : item)) };
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  const adjustUnreadCount = useNotificationsStore((state) => state.adjustUnreadCount);
  return useMutation({
    mutationFn: notificationsApi.markNotificationRead,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.lists() });
      const snapshot = queryClient.getQueriesData<Paginated<NotificationItem>>({ queryKey: notificationKeys.lists() });
      const wasUnread = snapshot.some(([, page]) => page?.data.some((item) => item.id === id && !item.readAt));
      patchListsAsRead(queryClient, (item) => item.id === id, new Date().toISOString());
      if (wasUnread) adjustUnreadCount(-1);
      return { snapshot, wasUnread };
    },
    onError: (_error, _id, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      if (context?.wasUnread) adjustUnreadCount(1);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  const setUnreadCount = useNotificationsStore((state) => state.setUnreadCount);
  return useMutation({
    mutationFn: notificationsApi.markAllNotificationsRead,
    onSuccess: (updated) => {
      patchListsAsRead(queryClient, () => true, new Date().toISOString());
      setUnreadCount(0);
      toast.success(updated === 1 ? "1 notificação marcada como lida." : `${updated} notificações marcadas como lidas.`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function usePushSubscription() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const topic = useSessionStore((state) => (state.status === "authenticated" ? (state.user?.pushTopic ?? null) : null));
  const pushEnabled = useNotificationsStore((state) => state.pushEnabled);
  const pushHydrated = useNotificationsStore((state) => state.pushHydrated);
  const hydratePush = useNotificationsStore((state) => state.hydratePush);

  useEffect(() => {
    if (!pushHydrated) hydratePush();
  }, [pushHydrated, hydratePush]);

  useEffect(() => {
    if (!topic || !pushEnabled) return;
    return subscribeToPushTopic(topic, (payload) => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      const path = toAppPath(payload.click);
      const open = (target: string | null) => router.push(target ?? notificationsHrefFor(window.location.pathname));
      if (document.visibilityState !== "visible") {
        showNativeNotification(payload, open);
        return;
      }
      toast(payload.title, {
        description: payload.message,
        action: { label: "Ver", onClick: () => open(path) },
      });
    });
  }, [topic, pushEnabled, queryClient, router]);
}
