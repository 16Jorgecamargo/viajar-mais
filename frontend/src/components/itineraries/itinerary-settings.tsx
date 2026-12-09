"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateItinerarySchema, type Itinerary, type UpdateItineraryInput } from "@viajar/contracts";
import { parseISO } from "date-fns";
import { Check, Copy, Globe2, Lock } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-picker";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateItineraryMutation } from "@/features/itineraries/hooks";
import { errorMessage, fieldErrorsFromDetails, isApiError } from "@/lib/api-error";
import { toIsoDate } from "@/lib/format";
import { shareUrlFor } from "./itinerary-format";

type SettingsValues = { title: string; startDate: string; endDate: string; notes: string };

function valuesOf(itinerary: Itinerary): SettingsValues {
  return { title: itinerary.title, startDate: itinerary.startDate ?? "", endDate: itinerary.endDate ?? "", notes: itinerary.notes ?? "" };
}

export function ItineraryDetailsForm({ itinerary, onSaved }: { itinerary: Itinerary; onSaved: () => void }) {
  const mutation = useUpdateItineraryMutation(itinerary.id);
  const form = useForm<SettingsValues>({
    resolver: zodResolver(updateItinerarySchema) as unknown as Resolver<SettingsValues>,
    defaultValues: valuesOf(itinerary),
  });
  const { errors, isDirty } = form.formState;
  const startDate = useWatch({ control: form.control, name: "startDate" });
  const endDate = useWatch({ control: form.control, name: "endDate" });
  const datesChanged = startDate !== (itinerary.startDate ?? "") || endDate !== (itinerary.endDate ?? "");

  const submit = form.handleSubmit((values) => {
    const input: UpdateItineraryInput = { title: values.title, notes: values.notes.trim() || null };
    if (datesChanged && values.startDate && values.endDate) {
      input.startDate = values.startDate;
      input.endDate = values.endDate;
    }
    mutation.mutate(input, {
      onSuccess: (next) => {
        form.reset(valuesOf(next));
        toast.success("Roteiro atualizado.");
        onSaved();
      },
      onError: (error) => {
        if (isApiError(error)) {
          for (const [field, message] of Object.entries(fieldErrorsFromDetails(error.details))) form.setError(field as keyof SettingsValues, { message });
        }
      },
    });
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormField label="Nome do roteiro" required error={errors.title?.message}>
        {(control) => <Input {...control} maxLength={120} {...form.register("title")} />}
      </FormField>
      <Controller
        control={form.control}
        name="endDate"
        render={({ field }) => (
          <FormField
            label="Ida e volta"
            error={errors.startDate?.message ?? errors.endDate?.message}
            hint={datesChanged ? "Atenção: dias que ficarem fora do novo período são apagados junto com as atividades deles." : "Até 60 dias por roteiro."}
          >
            {(control) => (
              <DateRangePicker
                {...control}
                minNights={0}
                value={startDate ? { from: parseISO(startDate), to: field.value ? parseISO(field.value) : undefined } : undefined}
                onChange={(range) => {
                  form.setValue("startDate", range?.from ? toIsoDate(range.from) : "", { shouldDirty: true });
                  field.onChange(range?.to ? toIsoDate(range.to) : range?.from ? toIsoDate(range.from) : "");
                }}
              />
            )}
          </FormField>
        )}
      />
      <FormField label="Anotações gerais" error={errors.notes?.message} hint="Lembretes da viagem toda: documentos, bagagem, contatos.">
        {(control) => <Textarea {...control} rows={3} maxLength={5000} {...form.register("notes")} />}
      </FormField>
      <FormAlert message={mutation.isError && !Object.keys(errors).length ? errorMessage(mutation.error) : null} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => form.reset(valuesOf(itinerary))} disabled={!isDirty || mutation.isPending}>
          Desfazer
        </Button>
        <Button type="submit" variant="secondary" loading={mutation.isPending} loadingText="Salvando…" disabled={!isDirty}>
          Salvar detalhes
        </Button>
      </div>
    </form>
  );
}

function subscribeNever() {
  return () => undefined;
}

export function ItineraryShareCard({ itinerary }: { itinerary: Itinerary }) {
  const mutation = useUpdateItineraryMutation(itinerary.id);
  const [copied, setCopied] = useState(false);
  const shareUrl = useSyncExternalStore(
    subscribeNever,
    () => shareUrlFor(itinerary.slug),
    () => `/roteiros/${itinerary.slug}`,
  );
  const isPublic = itinerary.visibility === "public";

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  return (
    <section aria-labelledby="itinerary-share-title" className="paper-light flex flex-col gap-3 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 id="itinerary-share-title" className="flex items-center gap-2 font-serif text-[1.25rem] font-bold text-forest-900">
            {isPublic ? <Globe2 aria-hidden="true" className="size-5 text-moss-700" /> : <Lock aria-hidden="true" className="size-5 text-ink-muted" />}
            {isPublic ? "Roteiro público" : "Roteiro privado"}
          </h2>
          <p className="text-[0.92rem] text-ink-muted">{isPublic ? "Quem tiver o link pode ver os dias e atividades. Reservas e valores não aparecem." : "Só você vê este roteiro."}</p>
        </div>
        <Switch
          checked={isPublic}
          disabled={mutation.isPending}
          aria-label="Tornar roteiro público"
          onCheckedChange={(checked) =>
            mutation.mutate(
              { visibility: checked ? "public" : "private" },
              {
                onSuccess: () => toast.success(checked ? "Roteiro público. Copie o link para compartilhar." : "Roteiro voltou a ser privado."),
                onError: (error) => toast.error(errorMessage(error)),
              },
            )
          }
        />
      </div>
      {isPublic ? (
        <div className="flex flex-col gap-2">
          <Input readOnly value={shareUrl} aria-label="Link de compartilhamento" onFocus={(event) => event.currentTarget.select()} className="h-11 text-[0.92rem]" />
          <Button variant="paper" onClick={copy} className="self-end">
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "Copiado" : "Copiar"}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
