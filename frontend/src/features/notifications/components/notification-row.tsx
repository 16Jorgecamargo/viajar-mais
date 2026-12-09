"use client";

import type { NotificationItem } from "@viajar/contracts";
import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRelative } from "@/lib/format";
import { notificationToneClass, notificationTypeMeta } from "./notification-type-meta";

interface NotificationRowProps {
  notification: NotificationItem;
  onMarkRead?: (id: string) => void;
  marking?: boolean;
  compact?: boolean;
}

export function NotificationRow({ notification, onMarkRead, marking, compact }: NotificationRowProps) {
  const meta = notificationTypeMeta[notification.type];
  const Icon = meta.icon;
  const unread = !notification.readAt;
  const markRead = () => {
    if (unread && onMarkRead) onMarkRead(notification.id);
  };
  const body = (
    <>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-[0.85rem_0.85rem_0.85rem_0.3rem] shadow-[0_2px_4px_rgb(48_30_8/0.22)]", notificationToneClass[meta.tone])}>
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("text-[1.04rem] text-forest-900", unread ? "font-semibold" : "font-medium")}>{notification.title}</span>
          <span className="text-[0.85rem] text-ink-muted">{meta.label}</span>
        </span>
        <span className={cn("text-[0.98rem] text-ink-soft", compact && "line-clamp-2")}>{notification.body}</span>
        <time dateTime={notification.createdAt} title={formatDateTime(notification.createdAt)} className="text-[0.88rem] text-ink-muted">
          {formatRelative(notification.createdAt)}
        </time>
      </span>
    </>
  );
  return (
    <div
      className={cn(
        "group relative flex items-start gap-3 rounded-field px-3 py-3 transition-colors sm:gap-4 sm:px-4",
        unread ? "bg-orange-100/55 hover:bg-orange-100/80" : "hover:bg-cream-200/70",
      )}
    >
      {unread ? <span aria-hidden="true" className="absolute left-1 top-4 h-8 w-1 rounded-full bg-terracotta-600" /> : null}
      {notification.link ? (
        <Link href={notification.link} onClick={markRead} className="flex min-w-0 flex-1 items-start gap-3 rounded-field outline-offset-4 sm:gap-4">
          {body}
          <ChevronRight aria-hidden="true" className="mt-3 size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 max-sm:hidden" />
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">{body}</div>
      )}
      {unread && onMarkRead ? (
        <button
          type="button"
          onClick={markRead}
          disabled={marking}
          aria-label={`Marcar "${notification.title}" como lida`}
          title="Marcar como lida"
          className="mt-1.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-cream-500 bg-cream-50 text-moss-800 shadow-[var(--shadow-bevel-paper)] transition-colors hover:bg-moss-100 disabled:opacity-50"
        >
          <Check aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      {unread ? <span className="sr-only">Não lida</span> : null}
    </div>
  );
}
