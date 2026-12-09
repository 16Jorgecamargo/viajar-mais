const PREFERENCE_KEY = "viajar:push-enabled";

export type PushPermission = NotificationPermission | "unsupported";

export interface PushPayload {
  id: string;
  title: string;
  message: string;
  click?: string;
}

export function isPushSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window && "EventSource" in window;
}

export function currentPushPermission(): PushPermission {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

const permissionListeners = new Set<() => void>();

export function subscribeToPermission(listener: () => void): () => void {
  permissionListeners.add(listener);
  window.addEventListener("focus", listener);
  return () => {
    permissionListeners.delete(listener);
    window.removeEventListener("focus", listener);
  };
}

export function serverPushPermission(): PushPermission {
  return "unsupported";
}

export async function requestPushPermission(): Promise<PushPermission> {
  if (!isPushSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  const result = await Notification.requestPermission();
  permissionListeners.forEach((listener) => listener());
  return result;
}

export function readPushPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PREFERENCE_KEY) === "true";
  } catch {
    return false;
  }
}

export function writePushPreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFERENCE_KEY, enabled ? "true" : "false");
  } catch {
    return;
  }
}

function ntfyBaseUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_NTFY_URL;
  if (!value) return null;
  return value.replace(/\/+$/, "");
}

function parsePayload(raw: string): PushPayload | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    const record = data as Record<string, unknown>;
    if (record.event !== "message") return null;
    if (typeof record.id !== "string" || typeof record.message !== "string") return null;
    return {
      id: record.id,
      title: typeof record.title === "string" && record.title ? record.title : "Viajar+",
      message: record.message,
      click: typeof record.click === "string" ? record.click : undefined,
    };
  } catch {
    return null;
  }
}

export function toAppPath(click: string | undefined): string | null {
  if (!click) return null;
  try {
    const url = new URL(click, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function subscribeToPushTopic(topic: string, onMessage: (payload: PushPayload) => void): () => void {
  const base = ntfyBaseUrl();
  if (!base || !topic || typeof window === "undefined" || !("EventSource" in window)) return () => undefined;
  const source = new EventSource(`${base}/${encodeURIComponent(topic)}/sse`);
  const handle = (event: MessageEvent<string>) => {
    const payload = parsePayload(event.data);
    if (payload) onMessage(payload);
  };
  source.addEventListener("message", handle);
  return () => {
    source.removeEventListener("message", handle);
    source.close();
  };
}

export function showNativeNotification(payload: PushPayload, onOpen: (path: string | null) => void) {
  if (currentPushPermission() !== "granted") return;
  const notification = new Notification(payload.title, {
    body: payload.message,
    icon: "/assets/images/favicon.png",
    tag: payload.id,
  });
  notification.onclick = () => {
    window.focus();
    onOpen(toAppPath(payload.click));
    notification.close();
  };
}
