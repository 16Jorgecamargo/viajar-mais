"use client";

import { BellRing, CheckCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnimatedList } from "@/components/motion/animated-list";
import { pluralize } from "@/lib/format";
import { useNotificationsStore } from "@/stores/notifications";
import { useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation, useNotificationsQuery } from "../hooks";
import { NotificationRow } from "./notification-row";
import { areaOf } from "@/lib/area";
import { PushSettings } from "@/features/users/components/push-settings";

const PAGE_SIZE = 10;
type Filter = "todas" | "nao-lidas";

function readPage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function NotificationListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-start gap-4 px-4 py-3">
          <Skeleton className="size-11 rounded-[0.85rem]" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PushHint() {
  const pathname = usePathname();
  const pushEnabled = useNotificationsStore((state) => state.pushEnabled);
  const hydrated = useNotificationsStore((state) => state.pushHydrated);
  if (!hydrated || pushEnabled) return null;
  const inAccount = areaOf(pathname) === "account";
  return (
    <div className="flex flex-col gap-3 rounded-card border border-dashed border-moss-600/45 bg-moss-100/50 px-5 py-4 sm:flex-row sm:items-center">
      <BellRing aria-hidden="true" className="size-6 shrink-0 text-moss-800" />
      <p className="flex-1 text-[0.98rem] text-moss-800">Receba avisos de reservas e pagamentos na hora, mesmo com a aba em segundo plano.</p>
      {inAccount ? (
        <Link href="/conta/configuracoes#notificacoes-navegador" className={buttonVariants({ variant: "paper", size: "sm" })}>
          Ativar avisos
        </Link>
      ) : (
        <div className="sm:max-w-sm">
          <PushSettings />
        </div>
      )}
    </div>
  );
}

export function NotificationCenter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter: Filter = searchParams.get("filtro") === "nao-lidas" ? "nao-lidas" : "todas";
  const page = readPage(searchParams.get("pagina"));
  const unreadCount = useNotificationsStore((state) => state.unreadCount);
  const query = useNotificationsQuery({ unread: filter === "nao-lidas", page, pageSize: PAGE_SIZE });
  const markRead = useMarkNotificationReadMutation();
  const markAll = useMarkAllNotificationsReadMutation();

  const navigate = (next: { filter?: Filter; page?: number }) => {
    const params = new URLSearchParams(searchParams.toString());
    const nextFilter = next.filter ?? filter;
    const nextPage = next.page ?? 1;
    if (nextFilter === "nao-lidas") params.set("filtro", "nao-lidas");
    else params.delete("filtro");
    if (nextPage > 1) params.set("pagina", String(nextPage));
    else params.delete("pagina");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  const items = query.data?.data ?? [];
  const meta = query.data?.meta;

  let content;
  if (query.isPending) {
    content = <NotificationListSkeleton />;
  } else if (query.isError) {
    content = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (items.length === 0 && filter === "nao-lidas") {
    content = (
      <EmptyState
        art="araucaria"
        title="Tudo lido por aqui"
        description="Você está em dia com as novidades. Quando algo mudar nas suas viagens, avisamos."
        action={
          <Button variant="paper" onClick={() => navigate({ filter: "todas" })}>
            Ver todas as notificações
          </Button>
        }
      />
    );
  } else if (items.length === 0 && page > 1) {
    content = (
      <EmptyState
        compact
        title="Esta página ficou vazia"
        description="As notificações mudaram desde a última visita."
        action={
          <Button variant="paper" onClick={() => navigate({ page: 1 })}>
            Voltar para a primeira página
          </Button>
        }
      />
    );
  } else if (items.length === 0) {
    content = (
      <EmptyState
        art="gralha"
        title="Nenhuma notificação ainda"
        description="Confirmações de reserva, pagamentos e pontos de fidelidade vão aparecer aqui."
      />
    );
  } else {
    content = (
      <AnimatedList
        items={items}
        getKey={(item) => item.id}
        className="flex flex-col gap-1.5"
        renderItem={(item) => (
          <NotificationRow notification={item} onMarkRead={(id) => markRead.mutate(id)} marking={markRead.isPending && markRead.variables === item.id} />
        )}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PushHint />
      <section aria-labelledby="notification-list-title" className="paper-light rounded-sheet border border-cream-500/80 p-3 shadow-[var(--shadow-paper)] sm:p-5">
        <h2 id="notification-list-title" className="sr-only">
          Lista de notificações
        </h2>
        <div className="flex flex-col gap-3 px-1 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={filter} onValueChange={(value) => navigate({ filter: value === "nao-lidas" ? "nao-lidas" : "todas" })}>
            <TabsList aria-label="Filtrar notificações">
              <TabsTrigger value="todas">Todas</TabsTrigger>
              <TabsTrigger value="nao-lidas">
                Não lidas
                {unreadCount > 0 ? <span className="rounded-full bg-terracotta-600 px-1.5 text-[0.78rem] font-semibold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            {meta ? <p className="text-[0.95rem] text-ink-muted" aria-live="polite">{pluralize(meta.total, "notificação", "notificações")}</p> : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAll.mutate()}
              loading={markAll.isPending}
              loadingText="Marcando…"
              disabled={unreadCount === 0}
            >
              <CheckCheck aria-hidden="true" />
              Marcar todas como lidas
            </Button>
          </div>
        </div>
        <div className="border-t border-dashed border-cream-500 pt-3">{content}</div>
        {meta && meta.totalPages > 1 ? (
          <Pagination className="mt-5" page={meta.page} totalPages={meta.totalPages} onPageChange={(target) => navigate({ page: target })} label="Páginas de notificações" />
        ) : null}
      </section>
    </div>
  );
}
