"use client";

import type { CouponView } from "@viajar/contracts";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { formatDiscount } from "@/components/admin/admin-labels";
import { AdminResults } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { IconButton } from "@/components/ui/icon-button";
import { formatCents, formatDate } from "@/lib/format";
import { useAdminCouponsQuery, useToggleCouponMutation } from "../hooks";
import { CouponFormDialog } from "./coupon-form-dialog";

const FILTER_KEYS = ["codigo", "ativo"] as const;
const activeOptions = [
  { value: "true", label: "Ativos" },
  { value: "false", label: "Inativos" },
] as const;

function validity(coupon: CouponView): string {
  if (!coupon.validFrom && !coupon.validUntil) return "Sem prazo";
  if (coupon.validFrom && coupon.validUntil) return `${formatDate(coupon.validFrom)} a ${formatDate(coupon.validUntil)}`;
  if (coupon.validUntil) return `Até ${formatDate(coupon.validUntil)}`;
  return `A partir de ${formatDate(coupon.validFrom as string)}`;
}

function usage(coupon: CouponView): string {
  return coupon.maxUses ? `${coupon.usedCount}/${coupon.maxUses}` : `${coupon.usedCount} · sem limite`;
}

function perUserLimit(coupon: CouponView): string {
  return coupon.maxUsesPerUser ? `${coupon.maxUsesPerUser} por pessoa` : "Sem limite por pessoa";
}

export function CouponsTab() {
  const filters = useUrlFilters(FILTER_KEYS);
  const active = pickOption(filters.values.ativo, ["true", "false"] as const);
  const query = useAdminCouponsQuery({ code: filters.values.codigo || undefined, active, page: filters.page, pageSize: 20 });
  const toggle = useToggleCouponMutation();
  const [editing, setEditing] = useState<{ open: boolean; coupon: CouponView | null }>({ open: false, coupon: null });

  const onToggle = (coupon: CouponView, next: boolean) =>
    toggle.mutate({ id: coupon.id, active: next }, { onSuccess: () => toast.success(next ? `Cupom ${coupon.code} ativado.` : `Cupom ${coupon.code} desativado.`) });

  const columns: DataTableColumn<CouponView>[] = [
    {
      id: "code",
      header: "Cupom",
      cell: (coupon) => (
        <div className="flex flex-col">
          <span className="font-mono font-semibold tracking-wide text-forest-900">{coupon.code}</span>
          <span className="line-clamp-1 max-w-[34ch] text-[0.9rem] text-ink-muted">{coupon.description}</span>
        </div>
      ),
    },
    {
      id: "discount",
      header: "Desconto",
      cell: (coupon) => (
        <div className="flex flex-col">
          <span className="font-semibold tabular-nums text-forest-900">{formatDiscount(coupon.discountType, coupon.discountValue)}</span>
          {coupon.minTotalCents > 0 ? <span className="text-[0.88rem] text-ink-muted">mín. {formatCents(coupon.minTotalCents)}</span> : null}
        </div>
      ),
    },
    { id: "validity", header: "Validade", cell: (coupon) => <span className="whitespace-nowrap text-ink-soft">{validity(coupon)}</span> },
    {
      id: "usage",
      header: "Usos",
      cell: (coupon) => (
        <div className="flex flex-col gap-1">
          <span className="tabular-nums text-ink-soft">{usage(coupon)}</span>
          <span className="text-[0.88rem] text-ink-muted">{perUserLimit(coupon)}</span>
          {coupon.userId ? <Badge tone="info" className="w-fit">Pessoal</Badge> : null}
        </div>
      ),
    },
    {
      id: "active",
      header: "Situação",
      cell: (coupon) => (
        <ActiveSwitch checked={coupon.active} label={`Cupom ${coupon.code} ativo`} pending={toggle.isPending && toggle.variables?.id === coupon.id} onChange={(next) => onToggle(coupon, next)} />
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (coupon) => (
        <div className="flex justify-end gap-1">
          <Button variant="paper" size="sm" onClick={() => setEditing({ open: true, coupon })} aria-label={`Editar cupom ${coupon.code}`}>
            <Pencil aria-hidden="true" />
            Editar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SearchFilter label="Código" value={filters.values.codigo} onChange={(codigo) => filters.update({ codigo })} placeholder="Ex.: INVERNO15" transform={(value) => value.toUpperCase()} />
        <SelectFilter label="Situação" value={active} onChange={(value) => filters.update({ ativo: value })} options={activeOptions} />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(coupon) => coupon.id}
        caption="Cupons de desconto"
        noun={["cupom", "cupons"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        toolbar={
          <Button variant="secondary" size="sm" onClick={() => setEditing({ open: true, coupon: null })}>
            <Plus aria-hidden="true" />
            Novo cupom
          </Button>
        }
        empty={{ title: "Nenhum cupom cadastrado", description: "Crie cupons para promoções de temporada ou campanhas.", art: "compass" }}
        mobileCard={(coupon) => (
          <div className="flex flex-col gap-2 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-mono font-semibold tracking-wide text-forest-900">{coupon.code}</span>
                <span className="text-[0.92rem] text-ink-muted">{coupon.description}</span>
              </div>
              <span className="shrink-0 font-semibold tabular-nums text-forest-900">{formatDiscount(coupon.discountType, coupon.discountValue)}</span>
            </div>
            <p className="text-[0.9rem] text-ink-muted">
              {validity(coupon)}
              {coupon.minTotalCents > 0 ? ` · mín. ${formatCents(coupon.minTotalCents)}` : ""} · usos {usage(coupon)} · {perUserLimit(coupon).toLowerCase()}
            </p>
            {coupon.userId ? <Badge tone="info" className="w-fit">Pessoal</Badge> : null}
            <div className="flex items-center justify-between gap-2">
              <ActiveSwitch checked={coupon.active} label={`Cupom ${coupon.code} ativo`} pending={toggle.isPending && toggle.variables?.id === coupon.id} onChange={(next) => onToggle(coupon, next)} />
              <div className="flex gap-1">
                <IconButton label={`Editar cupom ${coupon.code}`} onClick={() => setEditing({ open: true, coupon })}>
                  <Pencil aria-hidden="true" />
                </IconButton>
              </div>
            </div>
          </div>
        )}
      />
      <CouponFormDialog open={editing.open} coupon={editing.coupon} onOpenChange={(open) => setEditing((current) => ({ ...current, open }))} />
    </div>
  );
}
