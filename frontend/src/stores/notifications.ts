import { create } from "zustand";
import { readPushPreference, writePushPreference } from "@/features/notifications/push";

interface NotificationsState {
  unreadCount: number;
  pushEnabled: boolean;
  pushHydrated: boolean;
  setUnreadCount: (count: number) => void;
  adjustUnreadCount: (delta: number) => void;
  hydratePush: () => void;
  setPushEnabled: (enabled: boolean) => void;
  reset: () => void;
}

export const useNotificationsStore = create<NotificationsState>((set) => ({
  unreadCount: 0,
  pushEnabled: false,
  pushHydrated: false,
  setUnreadCount: (count) => set({ unreadCount: Math.max(0, count) }),
  adjustUnreadCount: (delta) => set((state) => ({ unreadCount: Math.max(0, state.unreadCount + delta) })),
  hydratePush: () => set({ pushEnabled: readPushPreference(), pushHydrated: true }),
  setPushEnabled: (enabled) => {
    writePushPreference(enabled);
    set({ pushEnabled: enabled, pushHydrated: true });
  },
  reset: () => set({ unreadCount: 0 }),
}));
