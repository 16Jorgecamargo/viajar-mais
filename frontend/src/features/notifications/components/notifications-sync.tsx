"use client";

import { usePushSubscription, useUnreadCountSync } from "../hooks";

export function NotificationsSync() {
  useUnreadCountSync();
  usePushSubscription();
  return null;
}
