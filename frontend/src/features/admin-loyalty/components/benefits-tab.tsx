"use client";

import type { BenefitView } from "@viajar/contracts";
import { Pencil, Plus, Sprout } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { formatDiscount } from "@/components/admin/admin-labels";
import { AdminResults } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { IconButton } from "@/components/ui/icon-button";
import { formatNumber } from "@/lib/format";
import { useAdminBenefitsQuery, useToggleBenefitMutation } from "../hooks";
import { BenefitFormDialog } from "./benefit-form-dialog";

const FILTER_KEYS = ["ativo"] as const;
const activeOptions = [
  { value: "true", label: "Disponíveis" },
  { value: "false", label: "Inativos" },
] as const;

function Points({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-forest-900">
      <Sprout aria-hidden="true" className="size-4 text-moss-700" />
      {formatNumber(value)} pts
    </span>
  );
}

export function BenefitsTab() {
  const filters = useUrlFilters(FILTER_KEYS);
  const active = pickOption(filters.values.ativo, ["true", "false"] as const);
  const query = useAdminBenefitsQuery({ active, page: filters.page, pageSize: 20 });
  const toggle = useToggleBenefitMutation();
  const [editing, setEditing] = useState<{ open: boolean; benefit: BenefitView | null }>({ open: false, benefit: null });

  const onToggle = (benefit: BenefitView, next: boolean) =>
    toggle.mutate({ id: benefit.id, active: next }, { onSuccess: () => toast.success(next ? `“${benefit.name}” disponível para resgate.` : `“${benefit.name}” desativado.`) });

  const columns: DataTableColumn<BenefitView>[] = [
    {
      id: "name",
      header: "Benefício",
      cell: (benefit) => (
        <div className="flex flex-col">
          <span className="font-semibold text-forest-900">{benefit.name}</span>
          <span className="line-clamp-1 max-w-[46ch] text-[0.9rem] text-ink-muted">{benefit.description}</span>
        </div>
      ),
    },
    { id: "cost", header: "Custo", cell: (benefit) => <Points value={benefit.costPoints} /> },
    { id: "discount", header: "Desconto", cell: (benefit) => <span className="font-semibold tabular-nums text-forest-900">{formatDiscount(benefit.discountType, benefit.discountValue)}</span> },
    {
      id: "active",
      header: "Situação",
      cell: (benefit) => (
        <ActiveSwitch checked={benefit.active} label={`Benefício ${benefit.name} ativo`} pending={toggle.isPending && toggle.variables?.id === benefit.id} onChange={(next) => onToggle(benefit, next)} />
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (benefit) => (
        <div className="flex justify-end gap-1">
          <Button variant="paper" size="sm" onClick={() => setEditing({ open: true, benefit })} aria-label={`Editar benefício ${benefit.name}`}>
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
        <SelectFilter label="Situação" value={active} onChange={(value) => filters.update({ ativo: value })} options={activeOptions} />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(benefit) => benefit.id}
        caption="Benefícios do programa de fidelidade"
        noun={["benefício", "benefícios"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        toolbar={
          <Button variant="secondary" size="sm" onClick={() => setEditing({ open: true, benefit: null })}>
            <Plus aria-hidden="true" />
            Novo benefício
          </Button>
        }
        empty={{ title: "Nenhum benefício no catálogo", description: "Cadastre benefícios para os turistas trocarem pelos pontos de fidelidade.", art: "araucaria" }}
        mobileCard={(benefit) => (
          <div className="flex flex-col gap-2 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-forest-900">{benefit.name}</p>
              <span className="shrink-0 font-semibold tabular-nums text-forest-900">{formatDiscount(benefit.discountType, benefit.discountValue)}</span>
            </div>
            <p className="text-[0.92rem] text-ink-muted">{benefit.description}</p>
            <Points value={benefit.costPoints} />
            <div className="flex items-center justify-between gap-2">
              <ActiveSwitch checked={benefit.active} label={`Benefício ${benefit.name} ativo`} pending={toggle.isPending && toggle.variables?.id === benefit.id} onChange={(next) => onToggle(benefit, next)} />
              <div className="flex gap-1">
                <IconButton label={`Editar benefício ${benefit.name}`} onClick={() => setEditing({ open: true, benefit })}>
                  <Pencil aria-hidden="true" />
                </IconButton>
              </div>
            </div>
          </div>
        )}
      />
      <BenefitFormDialog open={editing.open} benefit={editing.benefit} onOpenChange={(open) => setEditing((current) => ({ ...current, open }))} />
    </div>
  );
}
