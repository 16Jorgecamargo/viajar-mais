"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfileSchema, type UpdateProfileInput, type UserProfile } from "@viajar/contracts";
import { Lock, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { formatPhoneBR } from "@/lib/phone";
import { toIsoDate } from "@/lib/format";
import { useUpdateProfileMutation } from "../hooks";

const BIO_LIMIT = 600;
const editableFields = ["name", "phone", "city", "birthDate", "bio"] as const;

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : value;
}

function valuesFrom(profile: UserProfile): UpdateProfileInput {
  return {
    name: profile.name,
    phone: profile.phone ? formatPhoneBR(profile.phone) : "",
    city: profile.city,
    birthDate: profile.birthDate,
    bio: profile.bio,
  };
}

export function ProfileForm({ profile }: { profile: UserProfile }) {
  const update = useUpdateProfileMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    setValue,
    control,
    formState: { errors, isDirty },
  } = useForm<UpdateProfileInput>({ resolver: zodResolver(updateProfileSchema), defaultValues: valuesFrom(profile) });

  const bioLength = (useWatch({ control, name: "bio" }) ?? "").length;
  const phoneField = register("phone");

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    update.mutate(values, {
      onSuccess: (saved) => {
        reset(valuesFrom(saved));
        toast.success("Perfil atualizado.");
      },
      onError: (error) => setFormError(applyApiError(error, setError, editableFields)),
    });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Dados pessoais">
      <FormAlert message={formError} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Nome completo" error={errors.name?.message} required className="sm:col-span-2">
          {(control) => <Input {...control} {...register("name")} autoComplete="name" />}
        </FormField>
        <FormField label="E-mail" hint="Para trocar o e-mail, escreva para a equipe pela página de contato (/contato)." className="sm:col-span-2">
          {(control) => <Input {...control} value={profile.email} readOnly disabled leading={<Lock aria-hidden="true" />} />}
        </FormField>
        <FormField label="Telefone" error={errors.phone?.message} required>
          {(control) => (
            <Input
              {...control}
              {...phoneField}
              onChange={(event) => {
                setValue("phone", formatPhoneBR(event.target.value), { shouldDirty: true, shouldValidate: Boolean(errors.phone) });
              }}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(41) 99999-0000"
              leading={<Phone aria-hidden="true" />}
            />
          )}
        </FormField>
        <FormField label="Cidade" error={errors.city?.message}>
          {(control) => (
            <Input
              {...control}
              {...register("city", { setValueAs: emptyToNull })}
              autoComplete="address-level2"
              placeholder="Onde você mora"
              leading={<MapPin aria-hidden="true" />}
            />
          )}
        </FormField>
        <FormField label="Data de nascimento" error={errors.birthDate?.message} hint="Opcional. Fica só no seu perfil e não aparece para parceiros.">
          {(control) => <Input {...control} {...register("birthDate", { setValueAs: emptyToNull })} type="date" max={toIsoDate(new Date())} min="1900-01-01" />}
        </FormField>
        <FormField
          label="Apresentação"
          error={errors.bio?.message}
          className="sm:col-span-2"
          labelAside={
            <span className={bioLength > BIO_LIMIT ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"} aria-live="polite">
              {bioLength}/{BIO_LIMIT}
            </span>
          }
        >
          {(control) => (
            <Textarea {...control} {...register("bio", { setValueAs: emptyToNull })} rows={4} placeholder="Conte que tipo de viagem você gosta: serra, praia, trilha, café colonial…" />
          )}
        </FormField>
      </div>
      <div className="flex flex-col-reverse gap-3 border-t border-dashed border-cream-500 pt-5 sm:flex-row sm:items-center sm:justify-end">
        {isDirty ? (
          <Button variant="ghost" onClick={() => reset(valuesFrom(profile))} disabled={update.isPending}>
            Desfazer alterações
          </Button>
        ) : null}
        <Button type="submit" loading={update.isPending} loadingText="Salvando…" disabled={!isDirty}>
          Salvar perfil
        </Button>
      </div>
    </form>
  );
}
