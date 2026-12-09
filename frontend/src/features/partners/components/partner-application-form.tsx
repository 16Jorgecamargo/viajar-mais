"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { partnerApplicationSchema, type PartnerApplicationInput, type PartnerKind, type PartnerProfile } from "@viajar/contracts";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { Building2, IdCard, Phone } from "lucide-react";
import { useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { applyApiError } from "@/lib/form-errors";
import { formatPhoneBR } from "@/lib/phone";
import { useApplyForPartnershipMutation } from "../hooks";
import { documentKindLabel, formatPartnerDocument } from "../partner-format";

type FormInput = z.input<typeof partnerApplicationSchema>;

const DESCRIPTION_LIMIT = 2000;

const kindOptions: { value: PartnerKind; title: string; text: string; art: string }[] = [
  { value: "lodging", title: "Hospedagem", text: "Pousadas, hotéis, chalés, resorts e casas de temporada.", art: "/assets/images/journey/benefit-house.webp" },
  { value: "experience", title: "Experiências", text: "Passeios guiados, trilhas, aventura, gastronomia e cultura.", art: "/assets/images/journey/benefit-trail.webp" },
];

interface PartnerApplicationFormProps {
  previous?: PartnerProfile | null;
  onSubmitted?: (partner: PartnerProfile) => void;
  onCancel?: () => void;
}

export function PartnerApplicationForm({ previous, onSubmitted, onCancel }: PartnerApplicationFormProps) {
  const kindLabelId = useId();
  const kindErrorId = useId();
  const apply = useApplyForPartnershipMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormInput, unknown, PartnerApplicationInput>({
    resolver: zodResolver(partnerApplicationSchema),
    defaultValues: {
      kind: previous?.kind,
      tradeName: previous?.tradeName ?? "",
      document: previous ? formatPartnerDocument(previous.document) : "",
      phone: previous ? formatPhoneBR(previous.phone) : "",
      description: previous?.description ?? "",
    },
  });

  const documentValue = useWatch({ control, name: "document" }) ?? "";
  const descriptionLength = (useWatch({ control, name: "description" }) ?? "").length;

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    apply.mutate(values, {
      onSuccess: (partner) => onSubmitted?.(partner),
      onError: (error) => setFormError(applyApiError(error, setError, ["kind", "tradeName", "document", "phone", "description"])),
    });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6" aria-label="Solicitação de parceria">
      <FormAlert message={formError} />
      <div className="flex flex-col gap-2.5">
        <p id={kindLabelId} className="text-[1rem] font-semibold text-forest-900">
          O que você oferece?<span aria-hidden="true" className="ml-0.5 text-terracotta-700">*</span>
        </p>
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <RadioGroupPrimitive.Root
              aria-labelledby={kindLabelId}
              aria-describedby={errors.kind ? kindErrorId : undefined}
              aria-required="true"
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value as PartnerKind)}
              className="grid gap-3 sm:grid-cols-2"
            >
              {kindOptions.map((option) => (
                <RadioGroupPrimitive.Item
                  key={option.value}
                  value={option.value}
                  onBlur={field.onBlur}
                  className={cn(
                    "group relative flex flex-col items-start gap-2 overflow-hidden rounded-card border-2 bg-cream-50 p-4 pt-3 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[var(--shadow-paper)]",
                    "border-cream-500 data-[state=checked]:border-terracotta-600 data-[state=checked]:bg-terracotta-100/35 data-[state=checked]:shadow-[var(--shadow-paper)]",
                  )}
                >
                  <img src={option.art} alt="" aria-hidden="true" className="h-20 w-auto self-center object-contain drop-shadow-[0_4px_5px_rgb(48_30_8/0.25)]" />
                  <span className="font-serif text-[1.2rem] font-bold text-forest-900">{option.title}</span>
                  <span className="text-[0.95rem] text-ink-soft">{option.text}</span>
                  <span
                    aria-hidden="true"
                    className="absolute right-3 top-3 grid size-6 place-items-center rounded-full border-2 border-cream-600 bg-cream-50 group-data-[state=checked]:border-terracotta-600"
                  >
                    <span className="size-2.5 scale-0 rounded-full bg-terracotta-600 transition-transform group-data-[state=checked]:scale-100" />
                  </span>
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
          )}
        />
        <FieldError id={kindErrorId} message={errors.kind?.message} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Nome comercial" error={errors.tradeName?.message} required className="sm:col-span-2">
          {(fieldControl) => <Input {...fieldControl} {...register("tradeName")} autoComplete="organization" placeholder="Como os viajantes vão conhecer seu negócio" leading={<Building2 aria-hidden="true" />} />}
        </FormField>
        <FormField label={`Documento (${documentKindLabel(documentValue)})`} error={errors.document?.message} hint="CPF para pessoa física ou CNPJ para empresa." required>
          {(fieldControl) => (
            <Input
              {...fieldControl}
              {...register("document")}
              onChange={(event) => setValue("document", formatPartnerDocument(event.target.value), { shouldDirty: true, shouldValidate: Boolean(errors.document) })}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              maxLength={18}
              leading={<IdCard aria-hidden="true" />}
            />
          )}
        </FormField>
        <FormField label="Telefone comercial" error={errors.phone?.message} required>
          {(fieldControl) => (
            <Input
              {...fieldControl}
              {...register("phone")}
              onChange={(event) => setValue("phone", formatPhoneBR(event.target.value), { shouldDirty: true, shouldValidate: Boolean(errors.phone) })}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(41) 99999-0000"
              leading={<Phone aria-hidden="true" />}
            />
          )}
        </FormField>
        <FormField
          label="Conte sobre o seu negócio"
          error={errors.description?.message}
          required
          className="sm:col-span-2"
          hint="Onde fica, quantos quartos ou vagas, o que torna a experiência especial."
          labelAside={
            <span className={descriptionLength > DESCRIPTION_LIMIT ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"}>
              {descriptionLength}/{DESCRIPTION_LIMIT}
            </span>
          }
        >
          {(fieldControl) => <Textarea {...fieldControl} {...register("description")} rows={5} />}
        </FormField>
      </div>
      <div className="flex flex-col-reverse gap-3 border-t border-dashed border-cream-500 pt-5 sm:flex-row sm:items-center sm:justify-end">
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={apply.isPending}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" size="lg" loading={apply.isPending} loadingText="Enviando…">
          Enviar solicitação
        </Button>
      </div>
      <p className="text-[0.92rem] text-ink-muted">
        Usamos esses dados só para analisar a parceria e exibir o contato comercial aos viajantes que reservarem com você.
      </p>
    </form>
  );
}
