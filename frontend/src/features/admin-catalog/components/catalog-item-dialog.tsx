"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createAmenitySchema, type CreateAmenityInput } from "@viajar/contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { applyApiError } from "@/lib/form-errors";
import { emptyToNull, slugify } from "../slug";

export interface CatalogItemValues {
  name: string;
  slug: string;
  icon: string | null;
}

interface CatalogItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  initial: CatalogItemValues | null;
  pending: boolean;
  onSubmit: (values: CatalogItemValues, handlers: { onError: (error: unknown) => void }) => void;
}

const catalogItemSchema = createAmenitySchema.extend({
  name: z.string().trim().min(2, "Informe o nome com pelo menos 2 caracteres").max(80, "Use no máximo 80 caracteres"),
  slug: z
    .string()
    .trim()
    .min(2, "Informe o identificador com pelo menos 2 caracteres")
    .max(120, "Use no máximo 120 caracteres")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use apenas letras minúsculas, números e hífens"),
});

type FormInput = z.input<typeof catalogItemSchema>;

const blank: FormInput = { name: "", slug: "", icon: null };

export function CatalogItemDialog(props: CatalogItemDialogProps) {
  const { open, onOpenChange, pending } = props;
  const close = (next: boolean) => {
    if (pending) return;
    onOpenChange(next);
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>{open ? <CatalogItemForm key={props.initial?.slug ?? "new"} {...props} onClose={() => close(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function CatalogItemForm({ title, description, submitLabel, initial, pending, onSubmit, onClose }: CatalogItemDialogProps & { onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormInput, unknown, CreateAmenityInput>({ resolver: zodResolver(catalogItemSchema), defaultValues: initial ?? blank });

  const submit = handleSubmit((values) => {
    setFormError(null);
    onSubmit(
      { name: values.name, slug: values.slug, icon: values.icon ?? null },
      { onError: (error) => setFormError(applyApiError(error, setError, ["name", "slug", "icon"])) },
    );
  });

  const nameField = register("name", {
    onChange: (event: { target: { value: string } }) => {
      if (!slugTouched) setValue("slug", slugify(event.target.value), { shouldValidate: false });
    },
  });
  const slugField = register("slug", { onChange: () => setSlugTouched(true) });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <FormAlert message={formError} />
      <FormField label="Nome" required error={errors.name?.message}>
        {(control) => <Input {...control} {...nameField} autoComplete="off" />}
      </FormField>
      <FormField
        label="Identificador (slug)"
        required
        error={errors.slug?.message}
        hint="Aparece nos endereços e filtros. Use letras minúsculas, números e hífens."
      >
        {(control) => <Input {...control} {...slugField} autoComplete="off" spellCheck={false} />}
      </FormField>
      <FormField label="Ícone" error={errors.icon?.message} hint="Código do ícone usado no site, por exemplo tree ou wifi. Deixe vazio para não usar ícone.">
        {(control) => <Input {...control} {...register("icon", { setValueAs: emptyToNull })} autoComplete="off" spellCheck={false} />}
      </FormField>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={pending} loadingText="Salvando…">
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
