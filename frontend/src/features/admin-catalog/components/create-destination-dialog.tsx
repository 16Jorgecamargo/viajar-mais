"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createDestinationSchema, type CreateDestinationInput } from "@viajar/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { useCreateDestinationMutation } from "../hooks";
import { emptyToNull } from "../slug";
import { DestinationCategorySelect, RegionSelect } from "./reference-selects";

type FormInput = z.input<typeof createDestinationSchema>;

const defaults: FormInput = { name: "", municipality: "", regionCode: "", categoryId: null, summary: null };

export function CreateDestinationDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const create = useCreateDestinationMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, CreateDestinationInput>({ resolver: zodResolver(createDestinationSchema), defaultValues: defaults });

  const close = (next: boolean) => {
    if (create.isPending) return;
    if (!next) {
      reset(defaults);
      setFormError(null);
    }
    onOpenChange(next);
  };

  const submit = handleSubmit((values) => {
    setFormError(null);
    const input: CreateDestinationInput = { ...values, slug: values.slug || undefined };
    create.mutate(input, {
      onSuccess: (destination) => {
        toast.success(`${destination.name} foi criado como rascunho. Complete as informações e publique.`);
        reset(defaults);
        onOpenChange(false);
        router.push(`/admin/destinos/${destination.id}`);
      },
      onError: (error) => setFormError(applyApiError(error, setError, ["name", "municipality", "regionCode", "categoryId", "slug", "summary"])),
    });
  });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-xl">
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Novo destino</DialogTitle>
            <DialogDescription>O destino começa como rascunho. Depois de criado, você adiciona fotos, pontos de interesse e publica.</DialogDescription>
          </DialogHeader>
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nome" required error={errors.name?.message}>
              {(field) => <Input {...field} {...register("name")} autoComplete="off" />}
            </FormField>
            <FormField label="Município" required error={errors.municipality?.message}>
              {(field) => <Input {...field} {...register("municipality")} autoComplete="off" />}
            </FormField>
            <FormField label="Região" required error={errors.regionCode?.message ? "Escolha a região" : undefined}>
              {(field) => <Controller control={control} name="regionCode" render={({ field: { value, onChange } }) => <RegionSelect control={field} value={value} onChange={onChange} />} />}
            </FormField>
            <FormField label="Categoria" error={errors.categoryId?.message}>
              {(field) => (
                <Controller control={control} name="categoryId" render={({ field: { value, onChange } }) => <DestinationCategorySelect control={field} value={value} onChange={onChange} />} />
              )}
            </FormField>
          </div>
          <FormField label="Identificador (slug)" error={errors.slug?.message} hint="Opcional. Se ficar vazio, geramos a partir do nome.">
            {(field) => <Input {...field} {...register("slug", { setValueAs: (value) => emptyToNull(value) ?? undefined })} autoComplete="off" spellCheck={false} />}
          </FormField>
          <FormField label="Resumo" error={errors.summary?.message} hint="Uma frase que aparece nos cartões do mapa. Até 300 caracteres.">
            {(field) => <Textarea {...field} {...register("summary", { setValueAs: emptyToNull })} rows={2} />}
          </FormField>
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)} disabled={create.isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="secondary" loading={create.isPending} loadingText="Criando…">
              Criar destino
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
