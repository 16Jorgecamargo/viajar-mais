"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createItinerarySchema, type CreateItineraryInput } from "@viajar/contracts";
import { parseISO, startOfDay } from "date-fns";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useCreateItineraryMutation } from "@/features/itineraries/hooks";
import { errorMessage, fieldErrorsFromDetails, isApiError } from "@/lib/api-error";
import { toIsoDate } from "@/lib/format";

const defaults: CreateItineraryInput = { title: "", startDate: "", endDate: "", visibility: "private" };

export function CreateItineraryDialog({ triggerLabel = "Novo roteiro" }: { triggerLabel?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const mutation = useCreateItineraryMutation();
  const form = useForm<CreateItineraryInput>({
    resolver: zodResolver(createItinerarySchema) as Resolver<CreateItineraryInput>,
    defaultValues: defaults,
  });
  const { errors } = form.formState;
  const startDate = useWatch({ control: form.control, name: "startDate" });
  const today = startOfDay(new Date());

  const submit = form.handleSubmit((values) => {
    mutation.mutate(values, {
      onSuccess: (itinerary) => {
        setOpen(false);
        form.reset(defaults);
        router.push(`/conta/roteiros/${itinerary.id}`);
      },
      onError: (error) => {
        if (isApiError(error)) {
          for (const [field, message] of Object.entries(fieldErrorsFromDetails(error.details))) {
            form.setError(field as keyof CreateItineraryInput, { message });
          }
        }
      },
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) mutation.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo roteiro</DialogTitle>
          <DialogDescription>Dê um nome e escolha as datas. Os dias da viagem são criados automaticamente.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
          <FormField label="Nome do roteiro" required error={errors.title?.message}>
            {(control) => <Input {...control} placeholder="Ex.: Inverno nos Campos Gerais" maxLength={120} {...form.register("title")} />}
          </FormField>
          <Controller
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormField
                label="Ida e volta"
                required
                error={(errors.startDate || errors.endDate) && !startDate ? "Escolha as datas de ida e volta." : (errors.startDate?.message ?? errors.endDate?.message)}
                hint="Até 60 dias por roteiro."
              >
                {(control) => (
                  <DateRangePicker
                    {...control}
                    fromDate={today}
                    minNights={0}
                    disabledDays={{ before: today }}
                    value={
                      startDate
                        ? { from: parseISO(startDate), to: field.value ? parseISO(field.value) : undefined }
                        : undefined
                    }
                    onChange={(range) => {
                      form.setValue("startDate", range?.from ? toIsoDate(range.from) : "", { shouldValidate: form.formState.isSubmitted });
                      field.onChange(range?.to ? toIsoDate(range.to) : range?.from ? toIsoDate(range.from) : "");
                    }}
                  />
                )}
              </FormField>
            )}
          />
          <Controller
            control={form.control}
            name="visibility"
            render={({ field }) => (
              <label className="flex items-start justify-between gap-4 rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
                <span className="flex flex-col">
                  <span className="font-semibold text-forest-900">Roteiro público</span>
                  <span className="text-[0.92rem] text-ink-muted">Qualquer pessoa com o link poderá ver. Dá para mudar depois.</span>
                </span>
                <Switch checked={field.value === "public"} onCheckedChange={(checked) => field.onChange(checked ? "public" : "private")} aria-label="Roteiro público" />
              </label>
            )}
          />
          <FormAlert message={mutation.isError && !Object.keys(errors).length ? errorMessage(mutation.error) : null} />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={mutation.isPending} loadingText="Criando…">
              Criar roteiro
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
