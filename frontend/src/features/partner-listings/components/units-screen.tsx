"use client";

import type { PartnerUnit } from "@viajar/contracts";
import { BedDouble, CalendarRange, Pencil, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { ConfirmDialog } from "@/components/partner/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { QueryError } from "@/components/ui/query-error";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api-error";
import { formatCents, pluralize } from "@/lib/format";
import { useAccommodationQuery, useCreateUnitMutation, useDeleteUnitMutation, useUnitsQuery, useUpdateUnitMutation } from "../hooks";
import { AccommodationBreadcrumb, accommodationSubnav } from "./accommodation-editor";
import { EditorError, EditorSkeleton } from "./editor-states";
import { ListingSubnav } from "./listing-subnav";
import { UnitFormDialog } from "./unit-form-dialog";

export function UnitsScreen({ accommodationId }: { accommodationId: string }) {
  const accommodationQuery = useAccommodationQuery(accommodationId);
  const unitsQuery = useUnitsQuery(accommodationId);
  const create = useCreateUnitMutation(accommodationId);
  const update = useUpdateUnitMutation(accommodationId);
  const remove = useDeleteUnitMutation(accommodationId);
  const [editing, setEditing] = useState<PartnerUnit | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<PartnerUnit | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  if (accommodationQuery.isPending) return <EditorSkeleton />;
  if (accommodationQuery.isError) {
    return (
      <EditorError
        error={accommodationQuery.error}
        onRetry={() => void accommodationQuery.refetch()}
        retrying={accommodationQuery.isFetching}
        listHref="/parceiro/hospedagens"
        noun="Hospedagem"
      />
    );
  }
  const accommodation = accommodationQuery.data;
  const units = unitsQuery.data?.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const toggleActive = (unit: PartnerUnit, active: boolean) => {
    setTogglingId(unit.id);
    update.mutate(
      { unitId: unit.id, input: { active } },
      {
        onSuccess: (saved) => toast.success(saved.active ? `${saved.name} voltou para a venda.` : `${saved.name} saiu da venda.`),
        onError: (error) => toast.error(errorMessage(error)),
        onSettled: () => setTogglingId(null),
      },
    );
  };

  const columns: DataTableColumn<PartnerUnit>[] = [
    {
      id: "name",
      header: "Acomodação",
      cell: (unit) => (
        <div className="flex flex-col">
          <span className="font-semibold text-forest-900">{unit.name}</span>
          <span className="text-[0.9rem] text-ink-muted">{unit.bedSetup ?? "Camas não informadas"}</span>
        </div>
      ),
    },
    { id: "capacity", header: "Hóspedes", align: "center", cell: (unit) => <span className="tabular-nums">{unit.capacity}</span> },
    { id: "quantity", header: "Unidades", align: "center", cell: (unit) => <span className="tabular-nums">{unit.quantity}</span> },
    { id: "price", header: "Diária base", align: "end", cell: (unit) => <span className="font-semibold tabular-nums text-forest-900">{formatCents(unit.basePriceCents)}</span> },
    {
      id: "active",
      header: "À venda",
      align: "center",
      cell: (unit) => (
        <Switch
          checked={unit.active}
          disabled={togglingId === unit.id}
          onCheckedChange={(checked) => toggleActive(unit, checked)}
          aria-label={unit.active ? `Tirar ${unit.name} da venda` : `Colocar ${unit.name} à venda`}
        />
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (unit) => (
        <div className="flex justify-end gap-1">
          <IconButton
            label={`Editar ${unit.name}`}
            size="sm"
            onClick={() => {
              setEditing(unit);
              setFormOpen(true);
            }}
          >
            <Pencil aria-hidden="true" />
          </IconButton>
          <IconButton label={`Excluir ${unit.name}`} size="sm" onClick={() => setToDelete(unit)}>
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      ),
    },
  ];

  let body;
  if (unitsQuery.isError && !unitsQuery.data) {
    body = <QueryError error={unitsQuery.error} onRetry={() => void unitsQuery.refetch()} retrying={unitsQuery.isFetching} />;
  } else if (!unitsQuery.isPending && units.length === 0) {
    body = (
      <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
        <EmptyState
          art="gralha"
          title="Nenhuma acomodação cadastrada"
          description="Cadastre os tipos de quarto, chalé ou casa que você oferece. É preciso pelo menos uma acomodação ativa para enviar a hospedagem para análise."
          action={
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" />
              Adicionar acomodação
            </Button>
          }
        />
      </div>
    );
  } else {
    body = (
      <>
        <DataTable columns={columns} rows={units} getRowId={(unit) => unit.id} caption={`Acomodações de ${accommodation.name}`} loading={unitsQuery.isPending} loadingRows={3} className="hidden md:block" />
        <ul className="flex flex-col gap-3 md:hidden">
          {units.map((unit) => (
            <li key={unit.id} className="flex flex-col gap-3 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-forest-900">{unit.name}</p>
                  <p className="text-[0.92rem] text-ink-muted">{unit.bedSetup ?? "Camas não informadas"}</p>
                </div>
                <Badge tone={unit.active ? "success" : "neutral"}>{unit.active ? "À venda" : "Fora da venda"}</Badge>
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.93rem] text-ink-soft">
                <li className="inline-flex items-center gap-1">
                  <Users aria-hidden="true" className="size-3.5" />
                  {pluralize(unit.capacity, "hóspede", "hóspedes")}
                </li>
                <li className="inline-flex items-center gap-1">
                  <BedDouble aria-hidden="true" className="size-3.5" />
                  {pluralize(unit.quantity, "unidade", "unidades")}
                </li>
                <li className="font-semibold text-forest-900">{formatCents(unit.basePriceCents)} por noite</li>
              </ul>
              <div className="flex items-center justify-between gap-2 border-t border-dashed border-cream-500 pt-3">
                <label className="inline-flex items-center gap-2 text-[0.95rem] text-ink-soft">
                  <Switch checked={unit.active} disabled={togglingId === unit.id} onCheckedChange={(checked) => toggleActive(unit, checked)} />
                  À venda
                </label>
                <div className="flex gap-1">
                  <IconButton
                    label={`Editar ${unit.name}`}
                    size="sm"
                    onClick={() => {
                      setEditing(unit);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil aria-hidden="true" />
                  </IconButton>
                  <IconButton label={`Excluir ${unit.name}`} size="sm" onClick={() => setToDelete(unit)}>
                    <Trash2 aria-hidden="true" />
                  </IconButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        breadcrumb={<AccommodationBreadcrumb name={accommodation.name} id={accommodation.id} />}
        title="Acomodações"
        description="Tipos de quarto, chalé ou casa deste estabelecimento. Cada tipo tem capacidade, diária e quantidade de unidades."
        actions={
          <>
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" />
              Adicionar acomodação
            </Button>
            {units.length > 0 ? (
              <Link href={`/parceiro/disponibilidade?hospedagem=${accommodation.id}`} className={buttonVariants({ variant: "paper" })}>
                <CalendarRange aria-hidden="true" />
                Abrir calendário
              </Link>
            ) : null}
          </>
        }
      />
      <ListingSubnav items={accommodationSubnav(accommodation)} active="acomodacoes" label="Seções da hospedagem" />
      {body}
      <UnitFormDialog
        open={formOpen}
        unit={editing}
        pending={create.isPending || update.isPending}
        onOpenChange={setFormOpen}
        onSubmit={(values, onError) => {
          if (editing) {
            update.mutate(
              { unitId: editing.id, input: values },
              {
                onSuccess: () => {
                  setFormOpen(false);
                  toast.success("Acomodação atualizada.");
                },
                onError,
              },
            );
          } else {
            create.mutate(values, {
              onSuccess: (unit) => {
                setFormOpen(false);
                toast.success(`${unit.name} adicionada.`);
              },
              onError,
            });
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Excluir ${toDelete?.name ?? "acomodação"}?`}
        description="A acomodação some do anúncio e do calendário. Se houver reservas futuras, a exclusão é bloqueada; nesse caso, tire-a da venda."
        confirmLabel="Excluir acomodação"
        pendingLabel="Excluindo…"
        tone="danger"
        pending={remove.isPending}
        onConfirm={() => {
          if (!toDelete) return;
          remove.mutate(toDelete.id, {
            onSuccess: () => {
              toast.success("Acomodação excluída.");
              setToDelete(null);
            },
            onError: (error) => {
              toast.error(errorMessage(error));
              setToDelete(null);
            },
          });
        }}
      />
    </div>
  );
}
