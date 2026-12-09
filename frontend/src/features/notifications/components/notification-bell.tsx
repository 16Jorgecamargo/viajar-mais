"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { notificationsHrefFor } from "@/lib/area";
import { cn } from "@/lib/cn";
import { useNotificationsStore } from "@/stores/notifications";
import { useSessionStore } from "@/stores/session";
import { UnreadBadge } from "./unread-badge";

interface NotificationBellProps {
  tone?: "light" | "dark";
  className?: string;
}

export function NotificationBell({ tone = "light", className }: NotificationBellProps) {
  const pathname = usePathname();
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  const unread = useNotificationsStore((state) => state.unreadCount);
  if (!authenticated) return null;
  const label = unread > 0 ? `Notificações, ${unread} não ${unread === 1 ? "lida" : "lidas"}` : "Notificações";
  return (
    <Link
      href={notificationsHrefFor(pathname)}
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
        tone === "dark" ? "text-cream-200 hover:bg-cream-200/12" : "text-forest-900 hover:bg-forest-900/8",
        className,
      )}
    >
      <Bell aria-hidden="true" className="size-[1.3rem]" />
      <UnreadBadge count={unread} className="absolute -right-0.5 -top-0.5" />
    </Link>
  );
}
