"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { accommodationInputSchema, type DestinationRef, type PartnerAccommodation } from "@viajar/contracts";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { CategorySelect } from "./category-select";
import { DestinationCombobox } from "./destination-combobox";
import { PolicyPicker } from "./policy-picker";

const formSchema = accommodationInputSchema.omit({ amenityIds: true }).extend({
  destinationId: z.string().uuid("Escolha um destino da lista"),
  categoryId: z.string().uuid("Escolha o tipo de hospedagem"),
});
type FormInput = z.input<typeof formSchema>;
export type AccommodationFormValues = z.output<typeof formSchema>;

const fields = ["destinationId", "categoryId", "name", "summary", "description", "address", "houseRules", "checkInTime", "checkOutTime", "cancellationPolicy"] as const;

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() === "" ? null : value;
}

function defaultsFrom(accommodation: PartnerAccommodation | undefined): FormInput {
  if (!accommodation) {
    return { destinationId: "", categoryId: "", name: "", summary: "", description: "", address: "", houseRules: null, checkInTime: "14:00", checkOutTime: "11:00", cancellationPolicy: "moderate" };
  }
  return {
    destinationId: accommodation.destination.id,
    categoryId: accommodation.category.id,
    name: accommodation.name,
    summary: accommodation.summary,
    description: accommodation.description,
    address: accommodation.address,
    houseRules: accommodation.houseRules,
    checkInTime: accommodation.checkInTime,
    checkOutTime: accommodation.checkOutTime,
    cancellationPolicy: accommodation.cancellationPolicy,
  };
}

interface AccommodationFormProps {
  accommodation?: PartnerAccommodation;
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  onSubmit: (values: AccommodationFormValues, handlers: { onError: (error: unknown) => void; onSuccess: (saved: PartnerAccommodation) => void }) => void;
}

export function AccommodationForm({ accommodation, submitLabel, pendingLabel, pending, onSubmit }: AccommodationFormProps) {
  const policyLabelId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const [destination, setDestination] = useState<DestinationRef | null>(accommodation?.destination ?? null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormInput, unknown, AccommodationFormValues>({ resolver: zodResolver(formSchema), defaultValues: defaultsFrom(accommodation) });

  const submit = handleSubmit((values) => {
    setFormError(null);
    onSubmit(values, {
      onError: (error) => setFormError(applyApiError(error, setError, fields)),
      onSuccess: (saved) => {
        setDestination(saved.destination);
        reset(defaultsFrom(saved));
      },
    });
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6" aria-label="Dados do estabelecimento">
      <FormAlert message={formError} />
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-3 font-serif text-xl font-bold text-forest-900">Identificação</legend>
        <FormField label="Nome do estabelecimento" error={errors.name?.message} required className="sm:col-span-2">
          {(field) => <Input {...field} {...register("name")} placeholder="Pousada Recanto da Serra" maxLength={120} />}
        </FormField>
        <FormField label="Destino" error={errors.destinationId?.message} required hint="O destino define onde o anúncio aparece na busca.">
          {(field) => (
            <DestinationCombobox
              {...field}
              value={destination}
              onChange={(next) => {
                setDestination(next);
                setValue("destinationId", next?.id ?? "", { shouldDirty: true, shouldValidate: Boolean(errors.destinationId) });
              }}
            />
          )}
        </FormField>
        <FormField label="Tipo de hospedagem" error={errors.categoryId?.message} required>
          {(field) => (
            <Controller
              control={control}
              name="categoryId"
              render={({ field: categoryField }) => <CategorySelect {...field} scope="accommodation" value={categoryField.value || undefined} onChange={categoryField.onChange} />}
            />
          )}
        </FormField>
        <FormField label="Endereço" error={errors.address?.message} required className="sm:col-span-2">
          {(field) => <Input {...field} {...register("address")} placeholder="Rua, número, bairro e cidade" maxLength={200} autoComplete="street-address" />}
        </FormField>
      </fieldset>

      <fieldset className="grid gap-5 border-t border-dashed border-cream-500 pt-6">
        <legend className="sr-only">Apresentação</legend>
        <p aria-hidden="true" className="font-serif text-xl font-bold text-forest-900">Apresentação</p>
        <FormField label="Resumo" error={errors.summary?.message} required hint="Uma frase que aparece no cartão da busca. Entre 10 e 300 caracteres.">
          {(field) => <Input {...field} {...register("summary")} maxLength={300} placeholder="Chalés com lareira e café colonial no alto da serra" />}
        </FormField>
        <FormField label="Descrição completa" error={errors.description?.message} required hint="Conte como é o lugar, os quartos, a vizinhança e o que torna a estadia especial.">
          {(field) => <Textarea {...field} {...register("description")} rows={6} maxLength={5000} />}
        </FormField>
      </fieldset>

      <fieldset className="grid gap-5 border-t border-dashed border-cream-500 pt-6 sm:grid-cols-2">
        <legend className="sr-only">Regras da casa</legend>
        <p aria-hidden="true" className="font-serif text-xl font-bold text-forest-900 sm:col-span-2">Regras da casa</p>
        <FormField label="Entrada a partir de" error={errors.checkInTime?.message} required>
          {(field) => <Input {...field} {...register("checkInTime")} type="time" step={900} />}
        </FormField>
        <FormField label="Saída até" error={errors.checkOutTime?.message} required>
          {(field) => <Input {...field} {...register("checkOutTime")} type="time" step={900} />}
        </FormField>
        <FormField label="Regras da hospedagem" error={errors.houseRules?.message} hint="Animais, silêncio, fumo, visitas. Deixe em branco se não houver." className="sm:col-span-2">
          {(field) => <Textarea {...field} {...register("houseRules", { setValueAs: emptyToNull })} rows={4} maxLength={3000} />}
        </FormField>
      </fieldset>

      <fieldset className="flex flex-col gap-3 border-t border-dashed border-cream-500 pt-6">
        <legend className="sr-only">Política de cancelamento</legend>
        <p id={policyLabelId} className="font-serif text-xl font-bold text-forest-900">
          Política de cancelamento
        </p>
        <Controller control={control} name="cancellationPolicy" render={({ field }) => <PolicyPicker value={field.value ?? "moderate"} onChange={field.onChange} labelledBy={policyLabelId} />} />
      </fieldset>

      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col-reverse gap-3 border-t border-cream-500 bg-cream-50/95 px-5 py-4 backdrop-blur-sm sm:-mx-6 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        {accommodation && isDirty ? (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              reset(defaultsFrom(accommodation));
              setDestination(accommodation.destination);
            }}
          >
            Desfazer alterações
          </Button>
        ) : null}
        <Button type="submit" loading={pending} loadingText={pendingLabel} disabled={Boolean(accommodation) && !isDirty}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
