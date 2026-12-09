"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { bulkSessionsSchema, type PartnerExperience, type PartnerSession } from "@viajar/contracts";
import { addDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { MoneyInput } from "@/components/partner/money-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { IconButton } from "@/components/ui/icon-button";
import { applyApiError } from "@/lib/form-errors";
import { cn } from "@/lib/cn";
import { formatCents, pluralize, toIsoDate } from "@/lib/format";
import { useBulkSessionsMutation, useCreateSessionMutation, useUpdateSessionMutation } from "../hooks";

function toOptionalNumber(value: unknown): number | undefined {
  if (value === "" || value === null || value === undefined) return undefined;
  return Number(value);
}

const singleSchema = z
  .object({
    date: z.iso.date({ error: "Escolha a data" }),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe o horário"),
    capacity: z.number().int().min(1, "Mínimo de 1 vaga").max(500).optional(),
    priceCents: z.number().int().min(0).max(100_000_000).nullable(),
  })
  .refine((value) => new Date(`${value.date}T${value.time}:00`).getTime() > Date.now(), { message: "A sessão precisa começar no futuro", path: ["time"] });
type SingleValues = z.infer<typeof singleSchema>;

interface DialogBaseProps {
  experience: PartnerExperience;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function PriceHint({ experience }: { experience: PartnerExperience }) {
  return <>Deixe em branco para usar o preço da experiência ({formatCents(experience.pricePerPersonCents)}).</>;
}

export function CreateSessionDialog({ experience, open, onOpenChange }: DialogBaseProps) {
  const create = useCreateSessionMutation(experience.id);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<SingleValues>({
    resolver: zodResolver(singleSchema),
    defaultValues: { date: toIsoDate(addDays(new Date(), 1)), time: "09:00", capacity: experience.maxCapacity, priceCents: null },
  });

  const submit = handleSubmit((values) => {
    setFormError(null);
    create.mutate(
      { startsAt: new Date(`${values.date}T${values.time}:00`).toISOString(), capacity: values.capacity, priceCents: values.priceCents },
      {
        onSuccess: (session) => {
          toast.success(`Sessão criada para ${format(parseISO(session.startsAt), "dd/MM 'às' HH:mm")}.`);
          reset();
          onOpenChange(false);
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["capacity", "priceCents"])),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !create.isPending && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova sessão</DialogTitle>
          <DialogDescription>Uma data e um horário específicos. A duração segue a da experiência.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Nova sessão">
          <FormAlert message={formError} />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Data" error={errors.date?.message} required>
              {(field) => <Input {...field} {...register("date")} type="date" min={toIsoDate(new Date())} />}
            </FormField>
            <FormField label="Horário de início" error={errors.time?.message} required>
              {(field) => <Input {...field} {...register("time")} type="time" step={900} />}
            </FormField>
            <FormField label="Vagas" error={errors.capacity?.message} hint={`Máximo de ${experience.maxCapacity}.`}>
              {(field) => <Input {...field} {...register("capacity", { setValueAs: toOptionalNumber })} type="number" min={1} max={experience.maxCapacity} inputMode="numeric" />}
            </FormField>
            <FormField label="Preço por pessoa" error={errors.priceCents?.message} hint={<PriceHint experience={experience} />}>
              {(field) => <Controller control={control} name="priceCents" render={({ field: priceField }) => <MoneyInput {...field} value={priceField.value} onChange={priceField.onChange} placeholder="Preço padrão" />} />}
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={create.isPending}>
              Cancelar
            </Button>
            <Button type="submit" loading={create.isPending} loadingText="Criando…">
              Criar sessão
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const weekdayOptions = [
  { value: 1, short: "Seg", long: "segunda-feira" },
  { value: 2, short: "Ter", long: "terça-feira" },
  { value: 3, short: "Qua", long: "quarta-feira" },
  { value: 4, short: "Qui", long: "quinta-feira" },
  { value: 5, short: "Sex", long: "sexta-feira" },
  { value: 6, short: "Sáb", long: "sábado" },
  { value: 0, short: "Dom", long: "domingo" },
];

type BulkInput = z.input<typeof bulkSessionsSchema>;
type BulkValues = z.output<typeof bulkSessionsSchema>;

function estimateCount(from: string, to: string, weekdays: number[], times: string[]): number {
  if (!from || !to || to < from) return 0;
  let count = 0;
  for (let cursor = parseISO(from); toIsoDate(cursor) <= to; cursor = addDays(cursor, 1)) {
    if (weekdays.includes(cursor.getDay())) count += 1;
    if (count > 5000) break;
  }
  return count * times.length;
}

export function BulkSessionsDialog({ experience, open, onOpenChange }: DialogBaseProps) {
  const bulk = useBulkSessionsMutation(experience.id);
  const [formError, setFormError] = useState<string | null>(null);
  const [newTime, setNewTime] = useState("14:00");
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors },
  } = useForm<BulkInput, unknown, BulkValues>({
    resolver: zodResolver(bulkSessionsSchema),
    defaultValues: {
      from: toIsoDate(addDays(new Date(), 1)),
      to: toIsoDate(addDays(new Date(), 30)),
      weekdays: [6, 0],
      times: ["09:00"],
      capacity: experience.maxCapacity,
      priceCents: null,
    },
  });
  const [from, to, weekdays, times] = useWatch({ control, name: ["from", "to", "weekdays", "times"] });
  const estimate = estimateCount(from, to, weekdays, times);

  const toggleWeekday = (value: number) => {
    const next = weekdays.includes(value) ? weekdays.filter((day) => day !== value) : [...weekdays, value];
    setValue("weekdays", next, { shouldValidate: true });
  };
  const addTime = () => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(newTime) || times.includes(newTime)) return;
    setValue("times", [...times, newTime].sort(), { shouldValidate: true });
  };

  const submit = handleSubmit((values) => {
    setFormError(null);
    bulk.mutate(values, {
      onSuccess: (result) => {
        if (result.created === 0) toast.info("Todos esses horários já existiam. Nenhuma sessão nova foi criada.");
        else if (result.skipped > 0) toast.success(`${pluralize(result.created, "sessão criada", "sessões criadas")}. ${pluralize(result.skipped, "horário já existia", "horários já existiam")}.`);
        else toast.success(`${pluralize(result.created, "sessão criada", "sessões criadas")}.`);
        reset();
        onOpenChange(false);
      },
      onError: (error) => setFormError(applyApiError(error, setError, ["from", "to", "weekdays", "times", "capacity", "priceCents"])),
    });
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !bulk.isPending && onOpenChange(next)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Criar várias sessões</DialogTitle>
          <DialogDescription>Escolha o período, os dias da semana e os horários. Horários que já existem são mantidos.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Criar várias sessões">
          <FormAlert message={formError} />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="De" error={errors.from?.message} required>
              {(field) => <Input {...field} {...register("from")} type="date" min={toIsoDate(new Date())} />}
            </FormField>
            <FormField label="Até" error={errors.to?.message} required>
              {(field) => <Input {...field} {...register("to")} type="date" min={from} />}
            </FormField>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 font-semibold text-forest-900">Dias da semana</legend>
            <div className="flex flex-wrap gap-2">
              {weekdayOptions.map((option) => {
                const checked = weekdays.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={option.long}
                    onClick={() => toggleWeekday(option.value)}
                    className={cn(
                      "h-11 min-w-14 rounded-pill border px-3 font-semibold transition-colors",
                      checked ? "border-moss-700 bg-moss-600 text-white" : "border-cream-500 bg-cream-50 text-ink-soft hover:bg-cream-200",
                    )}
                  >
                    {option.short}
                  </button>
                );
              })}
            </div>
            {errors.weekdays?.message ? <p className="text-[0.92rem] font-medium text-danger-600">{errors.weekdays.message}</p> : null}
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 font-semibold text-forest-900">Horários de início</legend>
            <ul className="flex flex-wrap gap-2" aria-label="Horários escolhidos">
              {times.map((time) => (
                <li key={time} className="inline-flex h-10 items-center gap-1 rounded-pill border border-moss-600/50 bg-moss-100 pl-3.5 pr-1 font-semibold tabular-nums text-moss-800">
                  {time}
                  <IconButton label={`Remover ${time}`} size="sm" className="size-8" onClick={() => setValue("times", times.filter((item) => item !== time), { shouldValidate: true })}>
                    <X aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
            <div className="flex max-w-xs gap-2">
              <Input aria-label="Novo horário" type="time" step={900} value={newTime} onChange={(event) => setNewTime(event.target.value)} />
              <Button variant="paper" onClick={addTime} disabled={times.includes(newTime) || times.length >= 12} className="shrink-0">
                <Plus aria-hidden="true" />
                Adicionar
              </Button>
            </div>
            {errors.times?.message ? <p className="text-[0.92rem] font-medium text-danger-600">{errors.times.message}</p> : null}
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Vagas por sessão" error={errors.capacity?.message} hint={`Máximo de ${experience.maxCapacity}.`}>
              {(field) => <Input {...field} {...register("capacity", { setValueAs: toOptionalNumber })} type="number" min={1} max={experience.maxCapacity} inputMode="numeric" />}
            </FormField>
            <FormField label="Preço por pessoa" error={errors.priceCents?.message} hint={<PriceHint experience={experience} />}>
              {(field) => <Controller control={control} name="priceCents" render={({ field: priceField }) => <MoneyInput {...field} value={priceField.value ?? null} onChange={priceField.onChange} placeholder="Preço padrão" />} />}
            </FormField>
          </div>
          <p className="rounded-field border border-dashed border-moss-600/40 bg-moss-100/60 px-4 py-3 text-moss-800" aria-live="polite">
            {estimate > 0 ? `Serão até ${pluralize(estimate, "sessão", "sessões")} neste período.` : "Nenhuma sessão com estas escolhas."}
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={bulk.isPending}>
              Cancelar
            </Button>
            <Button type="submit" loading={bulk.isPending} loadingText="Criando sessões…" disabled={estimate === 0}>
              Criar sessões
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const editSchema = z.object({
  capacity: z.number({ error: "Informe as vagas" }).int().min(1, "Mínimo de 1 vaga").max(500),
  priceCents: z.number().int().min(0).max(100_000_000).nullable(),
});
type EditValues = z.infer<typeof editSchema>;

export function EditSessionDialog({ experience, session, onOpenChange }: { experience: PartnerExperience; session: PartnerSession | null; onOpenChange: (open: boolean) => void }) {
  const update = useUpdateSessionMutation(experience.id);
  return (
    <Dialog open={Boolean(session)} onOpenChange={(next) => !update.isPending && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar sessão</DialogTitle>
          <DialogDescription>{session ? format(parseISO(session.startsAt), "EEEE, d 'de' MMMM 'às' HH:mm", { locale: ptBR }) : null}</DialogDescription>
        </DialogHeader>
        {session ? <EditSessionForm key={session.id} experience={experience} session={session} onDone={() => onOpenChange(false)} pending={update.isPending} mutate={update.mutate} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditSessionForm({
  experience,
  session,
  onDone,
  pending,
  mutate,
}: {
  experience: PartnerExperience;
  session: PartnerSession;
  onDone: () => void;
  pending: boolean;
  mutate: ReturnType<typeof useUpdateSessionMutation>["mutate"];
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditValues>({ resolver: zodResolver(editSchema), defaultValues: { capacity: session.capacity, priceCents: session.priceCents } });
  const submit = handleSubmit((values) => {
    setFormError(null);
    mutate(
      { sessionId: session.id, input: values },
      {
        onSuccess: () => {
          toast.success("Sessão atualizada.");
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["capacity", "priceCents"])),
      },
    );
  });
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Editar sessão">
      <FormAlert message={formError} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Vagas" error={errors.capacity?.message} required hint={`${pluralize(session.reservedSeats, "vaga reservada", "vagas reservadas")}. Máximo de ${experience.maxCapacity}.`}>
          {(field) => <Input {...field} {...register("capacity", { valueAsNumber: true })} type="number" min={Math.max(session.reservedSeats, 1)} max={experience.maxCapacity} inputMode="numeric" />}
        </FormField>
        <FormField label="Preço por pessoa" error={errors.priceCents?.message} hint={<PriceHint experience={experience} />}>
          {(field) => <Controller control={control} name="priceCents" render={({ field: priceField }) => <MoneyInput {...field} value={priceField.value} onChange={priceField.onChange} placeholder="Preço padrão" />} />}
        </FormField>
      </div>
      <p className="text-[0.92rem] text-ink-muted">Novos preços valem para reservas futuras; quem já reservou mantém o valor pago.</p>
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending} loadingText="Salvando…">
          Salvar sessão
        </Button>
      </DialogFooter>
    </form>
  );
}
