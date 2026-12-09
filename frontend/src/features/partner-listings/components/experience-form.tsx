"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { experienceInputSchema, type DestinationRef, type PartnerExperience } from "@viajar/contracts";
import { Clock, MapPin, Users } from "lucide-react";
import { useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { MoneyInput } from "@/components/partner/money-input";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { formatDuration } from "../listing-meta";
import { CategorySelect } from "./category-select";
import { DestinationCombobox } from "./destination-combobox";
import { PolicyPicker } from "./policy-picker";

const formSchema = experienceInputSchema.extend({
  destinationId: z.string().uuid("Escolha um destino da lista"),
  categoryId: z.string().uuid("Escolha a categoria"),
});
type FormInput = z.input<typeof formSchema>;
export type ExperienceFormValues = z.output<typeof formSchema>;

const fields = [
  "destinationId",
  "categoryId",
  "name",
  "summary",
  "description",
  "meetingPoint",
  "durationMinutes",
  "pricePerPersonCents",
  "maxCapacity",
  "minAge",
  "included",
  "cancellationPolicy",
] as const;

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() === "" ? null : value;
}

function toNumber(value: unknown): number {
  if (value === "" || value === null || value === undefined) return Number.NaN;
  return Number(value);
}

function defaultsFrom(experience: PartnerExperience | undefined): FormInput {
  if (!experience) {
    return {
      destinationId: "",
      categoryId: "",
      name: "",
      summary: "",
      description: "",
      meetingPoint: "",
      durationMinutes: 120,
      pricePerPersonCents: Number.NaN,
      maxCapacity: 10,
      minAge: 0,
      included: null,
      cancellationPolicy: "flexible",
    };
  }
  return {
    destinationId: experience.destination.id,
    categoryId: experience.category.id,
    name: experience.name,
    summary: experience.summary,
    description: experience.description,
    meetingPoint: experience.meetingPoint,
    durationMinutes: experience.durationMinutes,
    pricePerPersonCents: experience.pricePerPersonCents,
    maxCapacity: experience.maxCapacity,
    minAge: experience.minAge,
    included: experience.included,
    cancellationPolicy: experience.cancellationPolicy,
  };
}

interface ExperienceFormProps {
  experience?: PartnerExperience;
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  onSubmit: (values: ExperienceFormValues, handlers: { onError: (error: unknown) => void; onSuccess: (saved: PartnerExperience) => void }) => void;
}

export function ExperienceForm({ experience, submitLabel, pendingLabel, pending, onSubmit }: ExperienceFormProps) {
  const policyLabelId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const [destination, setDestination] = useState<DestinationRef | null>(experience?.destination ?? null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormInput, unknown, ExperienceFormValues>({ resolver: zodResolver(formSchema), defaultValues: defaultsFrom(experience) });
  const duration = useWatch({ control, name: "durationMinutes" });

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

  const priceError = errors.pricePerPersonCents ? "Informe o preço por pessoa" : undefined;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6" aria-label="Dados da experiência">
      <FormAlert message={formError} />
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-3 font-serif text-xl font-bold text-forest-900">Identificação</legend>
        <FormField label="Nome da experiência" error={errors.name?.message} required className="sm:col-span-2">
          {(field) => <Input {...field} {...register("name")} placeholder="Trilha do Pico com café no cume" maxLength={120} />}
        </FormField>
        <FormField label="Destino" error={errors.destinationId?.message} required>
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
        <FormField label="Categoria" error={errors.categoryId?.message} required>
          {(field) => (
            <Controller
              control={control}
              name="categoryId"
              render={({ field: categoryField }) => <CategorySelect {...field} scope="experience" value={categoryField.value || undefined} onChange={categoryField.onChange} />}
            />
          )}
        </FormField>
        <FormField label="Ponto de encontro" error={errors.meetingPoint?.message} required className="sm:col-span-2" hint="Onde o grupo se reúne. Inclua uma referência fácil de achar.">
          {(field) => <Input {...field} {...register("meetingPoint")} maxLength={200} leading={<MapPin aria-hidden="true" />} placeholder="Portão do parque, ao lado da bilheteria" />}
        </FormField>
      </fieldset>

      <fieldset className="grid gap-5 border-t border-dashed border-cream-500 pt-6">
        <legend className="sr-only">Apresentação</legend>
        <p aria-hidden="true" className="font-serif text-xl font-bold text-forest-900">Apresentação</p>
        <FormField label="Resumo" error={errors.summary?.message} required hint="Uma frase para o cartão da busca. Entre 10 e 300 caracteres.">
          {(field) => <Input {...field} {...register("summary")} maxLength={300} />}
        </FormField>
        <FormField label="Descrição completa" error={errors.description?.message} required hint="Roteiro, nível de esforço, o que levar e o que torna o passeio especial.">
          {(field) => <Textarea {...field} {...register("description")} rows={6} maxLength={5000} />}
        </FormField>
        <FormField label="O que está incluído" error={errors.included?.message} hint="Guia, transporte, equipamentos, lanche. Deixe em branco se não houver.">
          {(field) => <Textarea {...field} {...register("included", { setValueAs: emptyToNull })} rows={3} maxLength={2000} />}
        </FormField>
      </fieldset>

      <fieldset className="grid gap-5 border-t border-dashed border-cream-500 pt-6 sm:grid-cols-2">
        <legend className="sr-only">Preço e grupo</legend>
        <p aria-hidden="true" className="font-serif text-xl font-bold text-forest-900 sm:col-span-2">Preço e grupo</p>
        <FormField label="Preço por pessoa" error={priceError} required hint="As sessões usam este preço, a não ser que você defina outro.">
          {(field) => (
            <Controller
              control={control}
              name="pricePerPersonCents"
              render={({ field: priceField }) => (
                <MoneyInput {...field} value={Number.isNaN(priceField.value) ? null : priceField.value} onChange={(cents) => priceField.onChange(cents ?? Number.NaN)} onBlur={priceField.onBlur} placeholder="0,00" />
              )}
            />
          )}
        </FormField>
        <FormField
          label="Duração em minutos"
          error={errors.durationMinutes ? errors.durationMinutes.message ?? "Informe a duração" : undefined}
          required
          hint={typeof duration === "number" && duration > 0 ? `Equivale a ${formatDuration(duration)}.` : "Mínimo de 15 minutos."}
        >
          {(field) => <Input {...field} {...register("durationMinutes", { setValueAs: toNumber })} type="number" min={15} step={15} inputMode="numeric" leading={<Clock aria-hidden="true" />} />}
        </FormField>
        <FormField label="Capacidade máxima por sessão" error={errors.maxCapacity ? errors.maxCapacity.message ?? "Informe a capacidade" : undefined} required>
          {(field) => <Input {...field} {...register("maxCapacity", { setValueAs: toNumber })} type="number" min={1} max={500} inputMode="numeric" leading={<Users aria-hidden="true" />} />}
        </FormField>
        <FormField label="Idade mínima" error={errors.minAge ? errors.minAge.message ?? "Informe a idade mínima" : undefined} hint="Use 0 para todas as idades.">
          {(field) => <Input {...field} {...register("minAge", { setValueAs: toNumber })} type="number" min={0} max={99} inputMode="numeric" />}
        </FormField>
      </fieldset>

      <fieldset className="flex flex-col gap-3 border-t border-dashed border-cream-500 pt-6">
        <legend className="sr-only">Política de cancelamento</legend>
        <p id={policyLabelId} className="font-serif text-xl font-bold text-forest-900">
          Política de cancelamento
        </p>
        <Controller control={control} name="cancellationPolicy" render={({ field }) => <PolicyPicker value={field.value ?? "flexible"} onChange={field.onChange} labelledBy={policyLabelId} />} />
      </fieldset>

      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col-reverse gap-3 border-t border-cream-500 bg-cream-50/95 px-5 py-4 backdrop-blur-sm sm:-mx-6 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        {experience && isDirty ? (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              reset(defaultsFrom(experience));
              setDestination(experience.destination);
            }}
          >
            Desfazer alterações
          </Button>
        ) : null}
        <Button type="submit" loading={pending} loadingText={pendingLabel} disabled={Boolean(experience) && !isDirty}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
