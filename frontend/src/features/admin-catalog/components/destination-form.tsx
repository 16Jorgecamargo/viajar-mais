"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateDestinationSchema, type AdminDestination, type UpdateDestinationInput } from "@viajar/contracts";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { SectionCard } from "@/components/admin/section-card";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { useUpdateDestinationMutation } from "../hooks";
import { emptyToNull, numberOrNull } from "../slug";
import { DestinationCategorySelect, RegionSelect } from "./reference-selects";

type FormInput = z.input<typeof updateDestinationSchema>;

const fieldNames = ["slug", "name", "municipality", "regionCode", "categoryId", "summary", "description", "travelTips", "bestSeason", "coverImage", "mapX", "mapY"] as const;

function toFormValues(destination: AdminDestination): FormInput {
  return {
    slug: destination.slug,
    name: destination.name,
    municipality: destination.municipality,
    regionCode: destination.region.code,
    categoryId: destination.category?.id ?? null,
    summary: destination.summary,
    description: destination.description,
    travelTips: destination.travelTips,
    bestSeason: destination.bestSeason,
    coverImage: destination.coverImage,
    mapX: destination.mapX,
    mapY: destination.mapY,
  };
}

export function DestinationForm({ destination }: { destination: AdminDestination }) {
  const update = useUpdateDestinationMutation(destination.id);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormInput, unknown, UpdateDestinationInput>({ resolver: zodResolver(updateDestinationSchema), defaultValues: toFormValues(destination) });

  useEffect(() => {
    reset(toFormValues(destination));
  }, [destination, reset]);

  const submit = handleSubmit((values) => {
    setFormError(null);
    update.mutate(values, {
      onSuccess: (updated) => toast.success(`${updated.name} salvo.`),
      onError: (error) => setFormError(applyApiError(error, setError, fieldNames)),
    });
  });

  const optionalText = { setValueAs: emptyToNull };
  const optionalNumber = { setValueAs: numberOrNull };

  return (
    <SectionCard title="Informações do destino" description="Texto público exibido na página do destino e no mapa.">
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <FormAlert message={formError} />
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="Nome" required error={errors.name?.message}>
            {(field) => <Input {...field} {...register("name")} autoComplete="off" />}
          </FormField>
          <FormField label="Município" required error={errors.municipality?.message}>
            {(field) => <Input {...field} {...register("municipality")} autoComplete="off" />}
          </FormField>
          <FormField label="Região" required error={errors.regionCode?.message}>
            {(field) => <Controller control={control} name="regionCode" render={({ field: { value, onChange } }) => <RegionSelect control={field} value={value} onChange={onChange} />} />}
          </FormField>
          <FormField label="Categoria" error={errors.categoryId?.message}>
            {(field) => (
              <Controller control={control} name="categoryId" render={({ field: { value, onChange } }) => <DestinationCategorySelect control={field} value={value} onChange={onChange} />} />
            )}
          </FormField>
          <FormField label="Identificador (slug)" required error={errors.slug?.message} hint="Mudar o slug muda o endereço público do destino.">
            {(field) => <Input {...field} {...register("slug")} autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField label="Melhor época" error={errors.bestSeason?.message} hint="Ex.: de outubro a março.">
            {(field) => <Input {...field} {...register("bestSeason", optionalText)} autoComplete="off" />}
          </FormField>
        </div>
        <FormField label="Resumo" error={errors.summary?.message} hint="Até 300 caracteres. Aparece nos cartões e no mapa.">
          {(field) => <Textarea {...field} {...register("summary", optionalText)} rows={2} />}
        </FormField>
        <FormField label="Descrição" error={errors.description?.message}>
          {(field) => <Textarea {...field} {...register("description", optionalText)} rows={6} />}
        </FormField>
        <FormField label="Dicas de viagem" error={errors.travelTips?.message}>
          {(field) => <Textarea {...field} {...register("travelTips", optionalText)} rows={4} />}
        </FormField>
        <div className="grid gap-4 md:grid-cols-[1fr_9rem_9rem]">
          <FormField label="Imagem de capa" error={errors.coverImage?.message} hint="Caminho da imagem. Você também pode escolher uma das fotos abaixo como capa.">
            {(field) => <Input {...field} {...register("coverImage", optionalText)} autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField label="Posição X no mapa" error={errors.mapX?.message}>
            {(field) => <Input {...field} {...register("mapX", optionalNumber)} type="number" inputMode="decimal" min={0} max={10000} />}
          </FormField>
          <FormField label="Posição Y no mapa" error={errors.mapY?.message}>
            {(field) => <Input {...field} {...register("mapY", optionalNumber)} type="number" inputMode="decimal" min={0} max={10000} />}
          </FormField>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-cream-300 pt-4">
          {isDirty ? <span className="mr-auto text-[0.92rem] text-ink-muted">Há alterações não salvas.</span> : null}
          <Button variant="ghost" onClick={() => reset(toFormValues(destination))} disabled={!isDirty || update.isPending}>
            Descartar
          </Button>
          <Button type="submit" variant="secondary" loading={update.isPending} loadingText="Salvando…" disabled={!isDirty}>
            Salvar informações
          </Button>
        </div>
      </form>
    </SectionCard>
  );
}
