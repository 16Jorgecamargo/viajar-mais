"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { NotificationListSkeleton } from "@/features/notifications/components/notification-center";
import { NotificationRow } from "@/features/notifications/components/notification-row";
import { useMarkNotificationReadMutation, useNotificationsQuery } from "@/features/notifications/hooks";
import { OverviewSection } from "./overview-layout";

const PREVIEW_SIZE = 4;

export function RecentNotificationsPreview() {
  const query = useNotificationsQuery({ unread: true, page: 1, pageSize: PREVIEW_SIZE });
  const markRead = useMarkNotificationReadMutation();
  if (query.isPending) return <NotificationListSkeleton rows={3} />;
  if (query.isError) return <QueryError compact error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  const items = query.data.data;
  if (items.length === 0) {
    return <EmptyState compact title="Nenhum aviso pendente" description="Você leu tudo. Novidades sobre reservas e pontos aparecem aqui." />;
  }
  const remaining = query.data.meta.total - items.length;
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item) => (
        <NotificationRow key={item.id} notification={item} compact onMarkRead={(id) => markRead.mutate(id)} marking={markRead.isPending && markRead.variables === item.id} />
      ))}
      {remaining > 0 ? <p className="px-4 pt-2 text-[0.95rem] text-ink-muted">E mais {remaining} não {remaining === 1 ? "lida" : "lidas"} na central.</p> : null}
    </div>
  );
}

export function RecentNotificationsSection() {
  return (
    <OverviewSection
      id="recent-notifications"
      title="Avisos não lidos"
      description="O que mudou nas suas reservas, pagamentos e pontos."
      action={{ href: "/conta/notificacoes", label: "Ver central" }}
      span="twoThirds"
    >
      <RecentNotificationsPreview />
    </OverviewSection>
  );
}
