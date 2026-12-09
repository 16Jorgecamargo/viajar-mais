"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { unitInputSchema, type PartnerUnit } from "@viajar/contracts";
import { BedDouble, Users } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { MoneyInput } from "@/components/partner/money-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";

type FormInput = z.input<typeof unitInputSchema>;
export type UnitFormValues = z.output<typeof unitInputSchema>;

const fields = ["name", "description", "capacity", "bedSetup", "basePriceCents", "quantity", "active"] as const;

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() === "" ? null : value;
}

function toNumber(value: unknown): number {
  if (value === "" || value === null || value === undefined) return Number.NaN;
  return Number(value);
}

function defaultsFrom(unit: PartnerUnit | null): FormInput {
  if (!unit) return { name: "", description: null, capacity: 2, bedSetup: null, basePriceCents: Number.NaN, quantity: 1, active: true };
  return { name: unit.name, description: unit.description, capacity: unit.capacity, bedSetup: unit.bedSetup, basePriceCents: unit.basePriceCents, quantity: unit.quantity, active: unit.active };
}

interface UnitFormDialogProps {
  open: boolean;
  unit: PartnerUnit | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UnitFormValues, onError: (error: unknown) => void) => void;
}

function UnitForm({ unit, pending, onCancel, onSubmit }: { unit: PartnerUnit | null; pending: boolean; onCancel: () => void; onSubmit: UnitFormDialogProps["onSubmit"] }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormInput, unknown, UnitFormValues>({ resolver: zodResolver(unitInputSchema), defaultValues: defaultsFrom(unit) });

  const submit = handleSubmit((values) => {
    setFormError(null);
    onSubmit(values, (error) => setFormError(applyApiError(error, setError, fields)));
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label={unit ? `Editar ${unit.name}` : "Nova acomodação"}>
      <FormAlert message={formError} />
      <FormField label="Nome da acomodação" error={errors.name?.message} required hint="Como o hóspede vai ver: Suíte com varanda, Chalé família…">
        {(field) => <Input {...field} {...register("name")} maxLength={120} />}
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Capacidade de hóspedes" error={errors.capacity ? errors.capacity.message ?? "Informe a capacidade" : undefined} required>
          {(field) => <Input {...field} {...register("capacity", { setValueAs: toNumber })} type="number" min={1} max={30} inputMode="numeric" leading={<Users aria-hidden="true" />} />}
        </FormField>
        <FormField label="Unidades iguais" error={errors.quantity ? errors.quantity.message ?? "Informe a quantidade" : undefined} required hint="Quantos quartos deste tipo existem.">
          {(field) => <Input {...field} {...register("quantity", { setValueAs: toNumber })} type="number" min={1} max={500} inputMode="numeric" />}
        </FormField>
        <FormField label="Diária base" error={errors.basePriceCents ? "Informe o valor da diária" : undefined} required hint="Ajuste datas específicas em Disponibilidade.">
          {(field) => (
            <Controller
              control={control}
              name="basePriceCents"
              render={({ field: priceField }) => (
                <MoneyInput {...field} value={Number.isNaN(priceField.value) ? null : priceField.value} onChange={(cents) => priceField.onChange(cents ?? Number.NaN)} onBlur={priceField.onBlur} placeholder="0,00" />
              )}
            />
          )}
        </FormField>
        <FormField label="Camas" error={errors.bedSetup?.message} hint="Ex.: 1 cama de casal e 1 de solteiro.">
          {(field) => <Input {...field} {...register("bedSetup", { setValueAs: emptyToNull })} maxLength={160} leading={<BedDouble aria-hidden="true" />} />}
        </FormField>
      </div>
      <FormField label="Descrição" error={errors.description?.message}>
        {(field) => <Textarea {...field} {...register("description", { setValueAs: emptyToNull })} rows={3} maxLength={2000} />}
      </FormField>
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <label className="flex items-start gap-3 rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
            <Switch checked={field.value ?? true} onCheckedChange={field.onChange} className="mt-0.5" aria-describedby="unit-active-hint" />
            <span className="flex flex-col">
              <span className="font-semibold text-forest-900">Disponível para reserva</span>
              <span id="unit-active-hint" className="text-[0.93rem] text-ink-muted">
                Desligue para tirar esta acomodação da venda sem apagar o histórico.
              </span>
            </span>
          </label>
        )}
      />
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending} loadingText="Salvando…">
          {unit ? "Salvar acomodação" : "Adicionar acomodação"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function UnitFormDialog({ open, unit, pending, onOpenChange, onSubmit }: UnitFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{unit ? `Editar ${unit.name}` : "Nova acomodação"}</DialogTitle>
          <DialogDescription>Cada tipo de acomodação tem capacidade, camas, diária e quantidade de unidades próprias.</DialogDescription>
        </DialogHeader>
        {open ? <UnitForm key={unit?.id ?? "new"} unit={unit} pending={pending} onCancel={() => onOpenChange(false)} onSubmit={onSubmit} /> : null}
      </DialogContent>
    </Dialog>
  );
}
