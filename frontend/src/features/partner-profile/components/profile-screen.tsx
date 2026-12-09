"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updatePartnerProfileSchema, type PartnerProfile, type UpdatePartnerProfileInput } from "@viajar/contracts";
import { BedDouble, Lock, Phone, Tent } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { documentKindLabel, formatPartnerDocument, partnerKindLabels, partnerStatusMeta } from "@/features/partners/partner-format";
import { applyApiError } from "@/lib/form-errors";
import { formatLongDate } from "@/lib/format";
import { formatPhoneBR } from "@/lib/phone";
import { usePartnerProfileQuery, useUpdatePartnerProfileMutation } from "../hooks";

const DESCRIPTION_LIMIT = 2000;
const fields = ["tradeName", "phone", "description"] as const;

function valuesFrom(profile: PartnerProfile): UpdatePartnerProfileInput {
  return { tradeName: profile.tradeName, phone: formatPhoneBR(profile.phone), description: profile.description };
}

function ProfileForm({ profile }: { profile: PartnerProfile }) {
  const update = useUpdatePartnerProfileMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdatePartnerProfileInput>({ resolver: zodResolver(updatePartnerProfileSchema), defaultValues: valuesFrom(profile) });
  const descriptionLength = (useWatch({ control, name: "description" }) ?? "").length;
  const phoneField = register("phone");

  const submit = handleSubmit((values) => {
    setFormError(null);
    update.mutate(values, {
      onSuccess: (saved) => {
        reset(valuesFrom(saved));
        toast.success("Perfil comercial atualizado.");
      },
      onError: (error) => setFormError(applyApiError(error, setError, fields)),
    });
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Perfil comercial">
      <FormAlert message={formError} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Nome comercial" error={errors.tradeName?.message} required className="sm:col-span-2" hint="Aparece nos anúncios e nos comprovantes de reserva.">
          {(field) => <Input {...field} {...register("tradeName")} maxLength={120} />}
        </FormField>
        <FormField label="Telefone de contato" error={errors.phone?.message} required>
          {(field) => (
            <Input
              {...field}
              {...phoneField}
              onChange={(event) => setValue("phone", formatPhoneBR(event.target.value), { shouldDirty: true, shouldValidate: Boolean(errors.phone) })}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              leading={<Phone aria-hidden="true" />}
            />
          )}
        </FormField>
        <FormField label={documentKindLabel(profile.document)} hint="Para alterar o documento, fale com a equipe Viajar+.">
          {(field) => <Input {...field} value={formatPartnerDocument(profile.document)} readOnly disabled leading={<Lock aria-hidden="true" />} />}
        </FormField>
        <FormField
          label="Sobre o negócio"
          error={errors.description?.message}
          required
          className="sm:col-span-2"
          labelAside={
            <span className={descriptionLength > DESCRIPTION_LIMIT ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"} aria-live="polite">
              {descriptionLength}/{DESCRIPTION_LIMIT}
            </span>
          }
        >
          {(field) => <Textarea {...field} {...register("description")} rows={6} />}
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

export function PartnerProfileScreen() {
  const query = usePartnerProfileQuery();
  if (query.isPending) {
    return (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]" aria-busy="true">
        <Skeleton className="h-[26rem] rounded-sheet" />
        <Skeleton className="h-52 rounded-sheet" />
      </div>
    );
  }
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  const profile = query.data;
  const status = partnerStatusMeta[profile.status];
  const KindIcon = profile.kind === "lodging" ? BedDouble : Tent;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <section className="paper-light rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6" aria-label="Dados do negócio">
        <ProfileForm key={profile.tradeName + profile.phone + profile.description} profile={profile} />
      </section>
      <aside aria-label="Situação da parceria" className="flex flex-col gap-3 rounded-sheet border border-cream-500/80 bg-cream-50 p-5 shadow-[var(--shadow-paper)]">
        <Badge tone={status.tone} className="self-start">
          Parceria {status.label.toLowerCase()}
        </Badge>
        <p className="inline-flex items-center gap-2 font-semibold text-forest-900">
          <KindIcon aria-hidden="true" className="size-4 text-moss-700" />
          {partnerKindLabels[profile.kind]}
        </p>
        <dl className="flex flex-col gap-2 text-[0.95rem]">
          <div>
            <dt className="text-ink-muted">Solicitada em</dt>
            <dd className="text-forest-900">{formatLongDate(profile.createdAt)}</dd>
          </div>
          {profile.reviewedAt ? (
            <div>
              <dt className="text-ink-muted">Aprovada em</dt>
              <dd className="text-forest-900">{formatLongDate(profile.reviewedAt)}</dd>
            </div>
          ) : null}
        </dl>
        <p className="border-t border-dashed border-cream-500 pt-3 text-[0.92rem] text-ink-muted">Seus dados pessoais de acesso ficam em Minha conta.</p>
      </aside>
    </div>
  );
}
