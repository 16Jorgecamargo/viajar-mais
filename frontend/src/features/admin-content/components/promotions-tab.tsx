"use client";

import { seasons, type Promotion } from "@viajar/contracts";
import { Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { formatDiscount, optionsFrom, seasonLabels } from "@/components/admin/admin-labels";
import { AdminResults } from "@/components/admin/admin-results";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ClearFiltersButton, FilterBar, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { IconButton } from "@/components/ui/icon-button";
import { formatDate } from "@/lib/format";
import { useAdminPromotionsQuery, useDeletePromotionMutation, useTogglePromotionMutation } from "../hooks";
import { PromotionFormDialog } from "./promotion-form-dialog";

const FILTER_KEYS = ["temporada", "ativo"] as const;
const seasonOptions = optionsFrom(seasonLabels);
const activeOptions = [
  { value: "true", label: "Ativas" },
  { value: "false", label: "Inativas" },
] as const;

function CouponTag({ promotion }: { promotion: Promotion }) {
  if (!promotion.coupon) return <span className="text-ink-muted">Sem cupom</span>;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[0.92rem] font-semibold text-forest-900">
      <Ticket aria-hidden="true" className="size-4 text-moss-700" />
      {promotion.coupon.code}
      <span className="font-sans font-normal text-ink-muted">({formatDiscount(promotion.coupon.discountType, promotion.coupon.discountValue)})</span>
    </span>
  );
}

export function PromotionsTab() {
  const filters = useUrlFilters(FILTER_KEYS);
  const season = pickOption(filters.values.temporada, seasons);
  const active = pickOption(filters.values.ativo, ["true", "false"] as const);
  const query = useAdminPromotionsQuery({ season, active, page: filters.page, pageSize: 20 });
  const toggle = useTogglePromotionMutation();
  const remove = useDeletePromotionMutation();
  const [editing, setEditing] = useState<{ open: boolean; promotion: Promotion | null }>({ open: false, promotion: null });
  const [target, setTarget] = useState<Promotion | null>(null);

  const onToggle = (promotion: Promotion, next: boolean) =>
    toggle.mutate({ id: promotion.id, active: next }, { onSuccess: () => toast.success(next ? "Promoção ativada." : "Promoção desativada.") });

  const columns: DataTableColumn<Promotion>[] = [
    {
      id: "title",
      header: "Promoção",
      cell: (promotion) => (
        <div className="flex flex-col">
          <span className="font-semibold text-forest-900">{promotion.title}</span>
          <span className="line-clamp-1 max-w-[46ch] text-[0.9rem] text-ink-muted">{promotion.subtitle}</span>
        </div>
      ),
    },
    { id: "season", header: "Temporada", cell: (promotion) => <Badge tone="info">{seasonLabels[promotion.season]}</Badge> },
    {
      id: "period",
      header: "Período",
      cell: (promotion) => (
        <span className="whitespace-nowrap text-ink-soft">
          {formatDate(promotion.startsAt)} a {formatDate(promotion.endsAt)}
        </span>
      ),
    },
    { id: "coupon", header: "Cupom", cell: (promotion) => <CouponTag promotion={promotion} /> },
    {
      id: "active",
      header: "Situação",
      cell: (promotion) => (
        <ActiveSwitch checked={promotion.active} label={`Promoção ${promotion.title} ativa`} pending={toggle.isPending && toggle.variables?.id === promotion.id} onChange={(next) => onToggle(promotion, next)} />
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (promotion) => (
        <div className="flex justify-end gap-1">
          <Button variant="paper" size="sm" onClick={() => setEditing({ open: true, promotion })} aria-label={`Editar promoção ${promotion.title}`}>
            <Pencil aria-hidden="true" />
            Editar
          </Button>
          <IconButton label={`Excluir promoção ${promotion.title}`} onClick={() => setTarget(promotion)}>
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SelectFilter label="Temporada" value={season} onChange={(value) => filters.update({ temporada: value })} options={seasonOptions} allLabel="Todas" />
        <SelectFilter label="Situação" value={active} onChange={(value) => filters.update({ ativo: value })} options={activeOptions} allLabel="Todas" />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(promotion) => promotion.id}
        caption="Promoções de temporada"
        noun={["promoção", "promoções"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        toolbar={
          <Button variant="secondary" size="sm" onClick={() => setEditing({ open: true, promotion: null })}>
            <Plus aria-hidden="true" />
            Nova promoção
          </Button>
        }
        empty={{ title: "Nenhuma promoção cadastrada", description: "Crie promoções de temporada para destacar na página inicial.", art: "falls" }}
        mobileCard={(promotion) => (
          <div className="flex flex-col gap-2 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
            <div className="flex items-center gap-2">
              <Badge tone="info">{seasonLabels[promotion.season]}</Badge>
              <span className="text-[0.9rem] text-ink-muted">
                {formatDate(promotion.startsAt)} a {formatDate(promotion.endsAt)}
              </span>
            </div>
            <p className="font-semibold text-forest-900">{promotion.title}</p>
            <p className="line-clamp-2 text-[0.92rem] text-ink-muted">{promotion.subtitle}</p>
            <CouponTag promotion={promotion} />
            <div className="flex items-center justify-between gap-2">
              <ActiveSwitch checked={promotion.active} label={`Promoção ${promotion.title} ativa`} pending={toggle.isPending && toggle.variables?.id === promotion.id} onChange={(next) => onToggle(promotion, next)} />
              <div className="flex gap-1">
                <IconButton label={`Editar promoção ${promotion.title}`} onClick={() => setEditing({ open: true, promotion })}>
                  <Pencil aria-hidden="true" />
                </IconButton>
                <IconButton label={`Excluir promoção ${promotion.title}`} onClick={() => setTarget(promotion)}>
                  <Trash2 aria-hidden="true" />
                </IconButton>
              </div>
            </div>
          </div>
        )}
      />
      <PromotionFormDialog open={editing.open} promotion={editing.promotion} onOpenChange={(open) => setEditing((current) => ({ ...current, open }))} />
      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        title="Excluir promoção?"
        description={
          <>
            <strong className="font-semibold text-forest-900">{target?.title}</strong> sai da vitrine. O cupom vinculado continua existindo.
          </>
        }
        confirmLabel="Excluir promoção"
        pendingLabel="Excluindo…"
        pending={remove.isPending}
        onConfirm={() => target && remove.mutate(target.id, { onSuccess: () => setTarget(null) })}
      />
    </div>
  );
}
