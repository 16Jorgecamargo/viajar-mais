"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { pointOfInterestInputSchema, type AdminDestination, type PointOfInterest, type PointOfInterestInput } from "@viajar/contracts";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { SectionCard } from "@/components/admin/section-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { useCreatePointMutation, useDeletePointMutation, useUpdatePointMutation } from "../hooks";
import { emptyToNull } from "../slug";

type FormInput = z.input<typeof pointOfInterestInputSchema>;
const blank: FormInput = { name: "", kind: "", description: null };

interface PointDialogProps {
  destinationId: string;
  point: PointOfInterest | "new" | null;
  onOpenChange: (open: boolean) => void;
}

function PointDialog({ destinationId, point, onOpenChange }: PointDialogProps) {
  const create = useCreatePointMutation(destinationId);
  const update = useUpdatePointMutation(destinationId);
  const pending = create.isPending || update.isPending;
  const close = (next: boolean) => {
    if (pending) return;
    onOpenChange(next);
  };
  return (
    <Dialog open={point !== null} onOpenChange={close}>
      <DialogContent>
        {point ? (
          <PointForm
            key={point === "new" ? "new" : point.id}
            point={point}
            create={create}
            update={update}
            onDone={() => onOpenChange(false)}
            onCancel={() => close(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

interface PointFormProps {
  point: PointOfInterest | "new";
  create: ReturnType<typeof useCreatePointMutation>;
  update: ReturnType<typeof useUpdatePointMutation>;
  onDone: () => void;
  onCancel: () => void;
}

function PointForm({ point, create, update, onDone, onCancel }: PointFormProps) {
  const pending = create.isPending || update.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormInput, unknown, PointOfInterestInput>({
    resolver: zodResolver(pointOfInterestInputSchema),
    defaultValues: point === "new" ? blank : { name: point.name, kind: point.kind, description: point.description },
  });

  const submit = handleSubmit((values) => {
    setFormError(null);
    const handlers = {
      onSuccess: (saved: PointOfInterest) => {
        toast.success(point === "new" ? `${saved.name} adicionado.` : `${saved.name} atualizado.`);
        onDone();
      },
      onError: (error: unknown) => setFormError(applyApiError(error, setError, ["name", "kind", "description"])),
    };
    if (point === "new") create.mutate(values, handlers);
    else update.mutate({ pointId: point.id, input: values }, handlers);
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{point === "new" ? "Novo ponto de interesse" : "Editar ponto de interesse"}</DialogTitle>
        <DialogDescription>Pontos de interesse aparecem na página do destino como o que vale a pena visitar.</DialogDescription>
      </DialogHeader>
      <FormAlert message={formError} />
      <FormField label="Nome" required error={errors.name?.message}>
        {(field) => <Input {...field} {...register("name")} autoComplete="off" />}
      </FormField>
      <FormField label="Tipo" required error={errors.kind?.message} hint="Ex.: natureza, museu, mirante.">
        {(field) => <Input {...field} {...register("kind")} autoComplete="off" />}
      </FormField>
      <FormField label="Descrição" error={errors.description?.message}>
        {(field) => <Textarea {...field} {...register("description", { setValueAs: emptyToNull })} rows={3} />}
      </FormField>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={pending} loadingText="Salvando…">
          {point === "new" ? "Adicionar" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DestinationPoints({ destination }: { destination: AdminDestination }) {
  const remove = useDeletePointMutation(destination.id);
  const [editing, setEditing] = useState<PointOfInterest | "new" | null>(null);
  const [removing, setRemoving] = useState<PointOfInterest | null>(null);

  return (
    <SectionCard
      title="Pontos de interesse"
      description="Atrações, mirantes e lugares que valem a visita."
      actions={
        <Button variant="paper" size="sm" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          Adicionar ponto
        </Button>
      }
    >
      {destination.pointsOfInterest.length === 0 ? (
        <EmptyState compact title="Nenhum ponto de interesse" description="Adicione atrações para orientar quem visita o destino." />
      ) : (
        <ul className="flex flex-col divide-y divide-cream-300">
          {destination.pointsOfInterest.map((point) => (
            <li key={point.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0 text-moss-700" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-semibold text-forest-900">
                  {point.name} <span className="ml-1 text-[0.88rem] font-medium text-ink-muted">· {point.kind}</span>
                </p>
                {point.description ? <p className="text-[0.95rem] text-ink-soft">{point.description}</p> : null}
              </div>
              <div className="flex shrink-0 gap-0.5">
                <IconButton label={`Editar ${point.name}`} size="sm" onClick={() => setEditing(point)}>
                  <Pencil />
                </IconButton>
                <IconButton label={`Excluir ${point.name}`} size="sm" onClick={() => setRemoving(point)} className="text-danger-600 hover:bg-danger-100">
                  <Trash2 />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <PointDialog destinationId={destination.id} point={editing} onOpenChange={(open) => !open && setEditing(null)} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Excluir ponto de interesse"
        description={
          <p>
            <strong className="font-semibold text-forest-900">{removing?.name}</strong> sai da página do destino.
          </p>
        }
        confirmLabel="Excluir"
        pendingLabel="Excluindo…"
        pending={remove.isPending}
        onConfirm={() => {
          if (!removing) return;
          const name = removing.name;
          remove.mutate(removing.id, {
            onSuccess: () => toast.success(`${name} excluído.`),
            onSettled: () => setRemoving(null),
          });
        }}
      />
    </SectionCard>
  );
}
