"use client";

import { roleCodes, userStatuses, type AdminUser, type UserStatus } from "@viajar/contracts";
import { ShieldCheck, UserCog } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { optionsFrom, optionsFromMeta, roleLabels, userStatusMeta } from "@/components/admin/admin-labels";
import { AdminResults, MobileRecord } from "@/components/admin/admin-results";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ClearFiltersButton, FilterBar, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Tooltip } from "@/components/ui/tooltip";
import { partnerKindLabels, partnerStatusMeta } from "@/features/partners/partner-format";
import { formatDate, formatRelative } from "@/lib/format";
import { useSessionStore } from "@/stores/session";
import { useAdminUsersQuery, useUpdateUserStatusMutation } from "../hooks";
import { EditRolesDialog } from "./edit-roles-dialog";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["q", "papel", "situacao"] as const;

function RoleBadges({ user }: { user: AdminUser }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {user.roles.map((role) => (
        <Badge key={role} tone={role === "admin" ? "forest" : role === "tourist" ? "neutral" : "info"}>
          {role === "admin" ? <ShieldCheck aria-hidden="true" /> : null}
          {roleLabels[role]}
        </Badge>
      ))}
    </div>
  );
}

interface RowActionsProps {
  user: AdminUser;
  isSelf: boolean;
  onRoles: (user: AdminUser) => void;
  onStatus: (user: AdminUser) => void;
}

function RowActions({ user, isSelf, onRoles, onStatus }: RowActionsProps) {
  const suspend = user.status === "active";
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 md:flex-nowrap">
      <Button variant="paper" size="sm" onClick={() => onRoles(user)} aria-label={`Editar papéis de ${user.name}`}>
        <UserCog aria-hidden="true" />
        Papéis
      </Button>
      {isSelf ? (
        <Tooltip content="Você não pode suspender a própria conta.">
          <span tabIndex={0} className="inline-flex rounded-pill">
            <Button variant="ghost" size="sm" disabled aria-label="Suspender (indisponível para a sua conta)">
              Suspender
            </Button>
          </span>
        </Tooltip>
      ) : (
        <Button variant={suspend ? "ghost" : "secondary"} size="sm" onClick={() => onStatus(user)} className={suspend ? "text-danger-700 hover:bg-danger-100" : undefined}>
          {suspend ? "Suspender" : "Reativar"}
        </Button>
      )}
    </div>
  );
}

export function AdminUsersScreen() {
  const currentUserId = useSessionStore((state) => state.user?.id);
  const filters = useUrlFilters(FILTER_KEYS);
  const role = pickOption(filters.values.papel, roleCodes);
  const status = pickOption(filters.values.situacao, userStatuses);
  const query = useAdminUsersQuery({ q: filters.values.q || undefined, role, status, page: filters.page, pageSize: PAGE_SIZE });
  const statusMutation = useUpdateUserStatusMutation();
  const [rolesTarget, setRolesTarget] = useState<AdminUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);

  const confirmStatus = (reason: string) => {
    if (!statusTarget) return;
    const next: UserStatus = statusTarget.status === "active" ? "suspended" : "active";
    statusMutation.mutate(
      { id: statusTarget.id, input: { status: next, ...(reason ? { reason } : {}) } },
      {
        onSuccess: (updated) => {
          toast.success(next === "suspended" ? `${updated.name} foi suspenso e não consegue mais entrar.` : `${updated.name} foi reativado.`);
          setStatusTarget(null);
        },
      },
    );
  };

  const columns: DataTableColumn<AdminUser>[] = [
    {
      id: "name",
      header: "Pessoa",
      cell: (user) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-semibold text-forest-900">
            {user.name}
            {user.id === currentUserId ? <span className="ml-2 text-[0.85rem] font-medium text-ink-muted">(você)</span> : null}
          </span>
          <span className="text-[0.9rem] text-ink-muted">{user.email}</span>
        </div>
      ),
    },
    { id: "roles", header: "Papéis", className: "min-w-[9rem]", cell: (user) => <RoleBadges user={user} /> },
    {
      id: "partner",
      header: "Parceria",
      className: "min-w-[12rem]",
      cell: (user) =>
        user.partner ? (
          <div className="flex flex-col gap-1">
            <span className="text-[0.95rem] text-forest-900">{user.partner.tradeName}</span>
            <span className="text-[0.88rem] text-ink-muted">
              {partnerKindLabels[user.partner.kind]} · {partnerStatusMeta[user.partner.status].label}
            </span>
          </div>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    { id: "status", header: "Situação", cell: (user) => <Badge tone={userStatusMeta[user.status].tone}>{userStatusMeta[user.status].label}</Badge> },
    {
      id: "activity",
      header: "Último acesso",
      cell: (user) => (
        <div className="flex flex-col whitespace-nowrap">
          <span className="text-ink-soft">{user.lastLoginAt ? formatRelative(user.lastLoginAt) : "Nunca entrou"}</span>
          <span className="text-[0.85rem] text-ink-muted">desde {formatDate(user.createdAt)}</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (user) => <RowActions user={user} isSelf={user.id === currentUserId} onRoles={setRolesTarget} onStatus={setStatusTarget} />,
    },
  ];

  const suspending = statusTarget?.status === "active";

  return (
    <div className="flex flex-col gap-5">
      <FilterBar>
        <SearchFilter label="Buscar" value={filters.values.q} onChange={(q) => filters.update({ q })} placeholder="Nome ou e-mail" />
        <SelectFilter label="Papel" value={role ?? ""} onChange={(papel) => filters.update({ papel })} options={optionsFrom(roleLabels)} />
        <SelectFilter label="Situação" value={status ?? ""} onChange={(situacao) => filters.update({ situacao })} options={optionsFromMeta(userStatusMeta)} allLabel="Todas" />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(user) => user.id}
        caption="Usuários da plataforma"
        noun={["usuário", "usuários"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        empty={{ title: "Nenhum usuário cadastrado", description: "Quem criar uma conta aparece aqui." }}
        mobileCard={(user) => (
          <MobileRecord>
            <div className="flex items-center justify-between gap-2">
              <Badge tone={userStatusMeta[user.status].tone}>{userStatusMeta[user.status].label}</Badge>
              <span className="text-[0.88rem] text-ink-muted">{user.lastLoginAt ? formatRelative(user.lastLoginAt) : "Nunca entrou"}</span>
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-forest-900">{user.name}</p>
              <p className="truncate text-[0.92rem] text-ink-muted">{user.email}</p>
            </div>
            <RoleBadges user={user} />
            <RowActions user={user} isSelf={user.id === currentUserId} onRoles={setRolesTarget} onStatus={setStatusTarget} />
          </MobileRecord>
        )}
      />
      <EditRolesDialog user={rolesTarget} isSelf={rolesTarget?.id === currentUserId} onOpenChange={(open) => !open && setRolesTarget(null)} />
      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={suspending ? "Suspender usuário" : "Reativar usuário"}
        description={
          statusTarget
            ? suspending
              ? `${statusTarget.name} perde o acesso imediatamente e as sessões abertas são encerradas.`
              : `${statusTarget.name} volta a conseguir entrar na plataforma.`
            : null
        }
        confirmLabel={suspending ? "Suspender" : "Reativar"}
        pendingLabel={suspending ? "Suspendendo…" : "Reativando…"}
        tone={suspending ? "danger" : "default"}
        pending={statusMutation.isPending}
        reason={{ label: "Motivo (opcional)", maxLength: 500, placeholder: suspending ? "Ex.: denúncias repetidas de comportamento abusivo." : undefined }}
        onConfirm={confirmStatus}
      />
    </div>
  );
}
