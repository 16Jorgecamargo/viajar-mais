"use client";

import type { AuditLogEntry } from "@viajar/contracts";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { AdminResults, MobileRecord } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, PeriodFilter, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { validPeriod } from "@/components/admin/period";
import { useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { useAdminUsersQuery } from "@/features/admin-users/hooks";
import { formatDateTime, formatRelative } from "@/lib/format";
import { useAuditLogsQuery } from "../hooks";
import { AuditEntrySheet } from "./audit-entry-sheet";
import { auditEntityLabels, describeAuditAction } from "./audit-labels";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["autor", "acao", "entidade", "de", "ate"] as const;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const entityOptions = Object.entries(auditEntityLabels).map(([value, label]) => ({ value, label }));

export function AdminAuditScreen() {
  const filters = useUrlFilters(FILTER_KEYS);
  const actorId = UUID_PATTERN.test(filters.values.autor) ? filters.values.autor : undefined;
  const entity = filters.values.entidade && auditEntityLabels[filters.values.entidade] ? filters.values.entidade : undefined;
  const period = validPeriod(filters.values.de, filters.values.ate);
  const query = useAuditLogsQuery({ actorId, action: filters.values.acao || undefined, entity, ...period, page: filters.page, pageSize: PAGE_SIZE });
  const admins = useAdminUsersQuery({ role: "admin", page: 1, pageSize: 50 });
  const actorOptions = (admins.data?.data ?? []).map((user) => ({ value: user.id, label: user.name }));
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const columns: DataTableColumn<AuditLogEntry>[] = [
    {
      id: "when",
      header: "Quando",
      cell: (row) => (
        <div className="flex flex-col whitespace-nowrap">
          <span className="text-forest-900">{formatDateTime(row.createdAt)}</span>
          <span className="text-[0.85rem] text-ink-muted">{formatRelative(row.createdAt)}</span>
        </div>
      ),
    },
    {
      id: "actor",
      header: "Quem",
      cell: (row) =>
        row.actor ? (
          <div className="flex flex-col">
            <span className="text-forest-900">{row.actor.name}</span>
            <span className="text-[0.88rem] text-ink-muted">{row.actor.email}</span>
          </div>
        ) : (
          <span className="text-ink-muted">Sistema</span>
        ),
    },
    {
      id: "action",
      header: "O que fez",
      cell: (row) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-forest-900">{describeAuditAction(row.action, row.entity)}</span>
          <code className="font-mono text-[0.82rem] text-ink-muted">{row.action}</code>
        </div>
      ),
    },
    { id: "entity", header: "Entidade", cell: (row) => <Badge tone="neutral">{auditEntityLabels[row.entity] ?? row.entity}</Badge> },
    {
      id: "open",
      header: <span className="sr-only">Detalhes</span>,
      align: "end",
      cell: (row) => (
        <Button variant="paper" size="sm" onClick={() => setSelected(row)} aria-label={`Ver detalhes do registro de ${formatDateTime(row.createdAt)}`}>
          Detalhes
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <FilterBar>
        <SelectFilter label="Quem" value={actorId ?? ""} onChange={(autor) => filters.update({ autor })} options={actorOptions} allLabel="Qualquer pessoa" />
        <SearchFilter label="Ação" value={filters.values.acao} onChange={(acao) => filters.update({ acao })} placeholder="Ex.: accommodation.approve" className="lg:min-w-56" />
        <SelectFilter label="Entidade" value={entity ?? ""} onChange={(entidade) => filters.update({ entidade })} options={entityOptions} allLabel="Todas" />
        <PeriodFilter from={filters.values.de} to={filters.values.ate} onChange={({ from, to }) => filters.update({ de: from, ate: to })} />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Registro de atividades administrativas"
        noun={["registro", "registros"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        empty={{ title: "Nenhuma atividade registrada", description: "Aprovações, edições e suspensões feitas no painel aparecem aqui.", art: "compass" }}
        mobileCard={(row) => (
          <MobileRecord onClick={() => setSelected(row)} label={`Ver detalhes: ${describeAuditAction(row.action, row.entity)}`}>
            <div className="flex items-center justify-between gap-2">
              <Badge tone="neutral">{auditEntityLabels[row.entity] ?? row.entity}</Badge>
              <span className="text-[0.85rem] text-ink-muted">{formatRelative(row.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold text-forest-900">{describeAuditAction(row.action, row.entity)}</span>
                <span className="truncate text-[0.9rem] text-ink-muted">{row.actor?.name ?? "Sistema"}</span>
              </div>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
            </div>
          </MobileRecord>
        )}
      />
      <AuditEntrySheet entry={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </div>
  );
}
