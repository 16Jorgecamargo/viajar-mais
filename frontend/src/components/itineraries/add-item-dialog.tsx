"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  itineraryItemFormSchema,
  type AccommodationCard,
  type ExperienceCard,
  type FavoriteTarget,
  type ItineraryDay,
  type ItineraryItemFormValues,
  type ReservationSummary,
} from "@viajar/contracts";
import { BedDouble, Check, Heart, Search, StickyNote, Tent, Ticket } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { reservationStatusMeta } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { QueryError } from "@/components/ui/query-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCreateItineraryItemMutation, useItineraryFavoritesQuery, useItinerarySearchQuery } from "@/features/itineraries/hooks";
import { useReservationsQuery } from "@/features/reservations/hooks";
import { errorMessage } from "@/lib/api-error";
import { applyApiError } from "@/lib/form-errors";
import { cn } from "@/lib/cn";
import { formatCents, formatDate } from "@/lib/format";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { dayLabel } from "./itinerary-format";

type TabValue = "favorites" | "search" | "reservations" | "note";

interface Pick {
  kind: FavoriteTarget;
  targetId: string;
  name: string;
  subtitle: string;
  image: string | null;
  reservationId: string | null;
}

interface PickOptionProps {
  pick: Pick;
  selected: boolean;
  onSelect: (pick: Pick) => void;
  meta?: string;
}

function PickOption({ pick, selected, onSelect, meta }: PickOptionProps) {
  const Icon = pick.kind === "accommodation" ? BedDouble : Tent;
  return (
    <li>
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={() => onSelect(pick)}
        className={cn(
          "flex w-full items-center gap-3 rounded-field border px-3 py-2.5 text-left transition-[border-color,background-color]",
          selected ? "border-terracotta-600 bg-orange-100/45 shadow-[inset_0_0_0_1px_var(--color-terracotta-600)]" : "border-cream-500 bg-cream-50 hover:border-cream-600",
        )}
      >
        {pick.image ? (
          <img src={pick.image} alt="" aria-hidden="true" className="size-12 shrink-0 rounded-sm border border-cream-500 object-cover" />
        ) : (
          <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-sm bg-cream-300 text-forest-900">
            <Icon className="size-5" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold text-forest-900">{pick.name}</span>
          <span className="flex items-center gap-1.5 truncate text-[0.88rem] text-ink-muted">
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            {pick.subtitle}
          </span>
          {meta ? <span className="truncate text-[0.85rem] font-semibold text-moss-700">{meta}</span> : null}
        </span>
        {selected ? <Check aria-hidden="true" className="size-5 shrink-0 text-terracotta-700" /> : null}
      </button>
    </li>
  );
}

function ListSkeleton() {
  return (
    <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Carregando opções">
      {Array.from({ length: 3 }, (_, index) => (
        <li key={index} className="flex items-center gap-3 rounded-field border border-cream-500 bg-cream-50 px-3 py-2.5">
          <Skeleton className="size-12 rounded-sm" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function FavoritesTab({ active, selected, onSelect }: { active: boolean; selected: Pick | null; onSelect: (pick: Pick) => void }) {
  const query = useItineraryFavoritesQuery({ pageSize: 50 }, active);
  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <QueryError compact error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  if (query.data.data.length === 0) {
    return (
      <EmptyState
        compact
        title="Nenhum favorito ainda"
        description="Toque no coração das hospedagens e experiências que chamarem sua atenção. Elas aparecem aqui."
        action={
          <Link href="/explorar" className={buttonVariants({ variant: "paper", size: "sm" })}>
            Explorar o Paraná
          </Link>
        }
      />
    );
  }
  return (
    <ul role="radiogroup" aria-label="Favoritos" className="flex flex-col gap-2">
      {query.data.data.map((favorite) => (
        <PickOption
          key={favorite.id}
          selected={selected?.targetId === favorite.targetId && !selected.reservationId}
          onSelect={onSelect}
          pick={{
            kind: favorite.target,
            targetId: favorite.targetId,
            name: favorite.card.name,
            subtitle: `${favorite.target === "accommodation" ? "Hospedagem" : "Experiência"} · ${favorite.card.destination.name}`,
            image: favorite.card.coverImage,
            reservationId: null,
          }}
        />
      ))}
    </ul>
  );
}

function accommodationPick(card: AccommodationCard): Pick {
  return { kind: "accommodation", targetId: card.id, name: card.name, subtitle: `Hospedagem · ${card.destination.name}`, image: card.coverPhoto?.url ?? null, reservationId: null };
}

function experiencePick(card: ExperienceCard): Pick {
  return { kind: "experience", targetId: card.id, name: card.name, subtitle: `Experiência · ${card.destination.name}`, image: card.coverPhoto?.url ?? null, reservationId: null };
}

function SearchTab({ active, selected, onSelect }: { active: boolean; selected: Pick | null; onSelect: (pick: Pick) => void }) {
  const [term, setTerm] = useState("");
  const q = useDebouncedValue(term.trim(), 350);
  const query = useItinerarySearchQuery({ type: "all", q, pageSize: 6 }, active && q.length >= 2);
  const picks = useMemo(
    () => [...(query.data?.accommodations?.data ?? []).map(accommodationPick), ...(query.data?.experiences?.data ?? []).map(experiencePick)],
    [query.data],
  );
  let body;
  if (q.length < 2) body = <p className="px-1 text-[0.95rem] text-ink-muted">Digite ao menos duas letras: nome do lugar, cidade ou tipo de passeio.</p>;
  else if (query.isPending) body = <ListSkeleton />;
  else if (query.isError) body = <QueryError compact error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  else if (picks.length === 0) {
    body = (
      <EmptyState
        compact
        title={`Nada encontrado para “${q}”`}
        description="Tente outra palavra ou o nome da cidade."
        action={
          <Button variant="paper" size="sm" onClick={() => setTerm("")}>
            Limpar busca
          </Button>
        }
      />
    );
  } else {
    body = (
      <ul role="radiogroup" aria-label="Resultados da busca" className={cn("flex flex-col gap-2 transition-opacity", query.isFetching && "opacity-60")}>
        {picks.map((pick) => (
          <PickOption key={`${pick.kind}-${pick.targetId}`} pick={pick} selected={selected?.targetId === pick.targetId && !selected.reservationId} onSelect={onSelect} />
        ))}
      </ul>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Buscar hospedagens e experiências"
        aria-label="Buscar hospedagens e experiências"
        leading={<Search aria-hidden="true" />}
        maxLength={120}
      />
      {body}
    </div>
  );
}

function reservationPick(reservation: ReservationSummary): Pick {
  const when = reservation.checkIn
    ? `${formatDate(reservation.checkIn, "d MMM")}${reservation.checkOut ? ` – ${formatDate(reservation.checkOut, "d MMM")}` : ""}`
    : reservation.startsAt
      ? formatDate(reservation.startsAt, "d MMM 'às' HH:mm")
      : "";
  return {
    kind: reservation.kind === "lodging" ? "accommodation" : "experience",
    targetId: reservation.listing.id,
    name: reservation.listing.name,
    subtitle: [reservation.listing.destinationName, when].filter(Boolean).join(" · "),
    image: reservation.listing.coverImage,
    reservationId: reservation.id,
  };
}

function ReservationsTab({ selected, onSelect }: { selected: Pick | null; onSelect: (pick: Pick) => void }) {
  const query = useReservationsQuery({ page: 1, pageSize: 50 });
  const reservations = useMemo(() => (query.data?.data ?? []).filter((reservation) => reservation.status !== "cancelled"), [query.data]);
  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <QueryError compact error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  if (reservations.length === 0) {
    return (
      <EmptyState
        compact
        title="Nenhuma reserva ativa"
        description="Quando você reservar uma hospedagem ou experiência, ela pode entrar no roteiro já com o código da reserva."
      />
    );
  }
  return (
    <ul role="radiogroup" aria-label="Minhas reservas" className="flex flex-col gap-2">
      {reservations.map((reservation) => (
        <PickOption
          key={reservation.id}
          pick={reservationPick(reservation)}
          selected={selected?.reservationId === reservation.id}
          onSelect={onSelect}
          meta={`${reservation.code} · ${reservationStatusMeta[reservation.status].label} · ${formatCents(reservation.totalCents)}`}
        />
      ))}
    </ul>
  );
}

interface AddItemDialogProps {
  itineraryId: string;
  days: ItineraryDay[];
  day: ItineraryDay | null;
  onOpenChange: (open: boolean) => void;
}

export function AddItemDialog({ itineraryId, days, day, onOpenChange }: AddItemDialogProps) {
  const open = Boolean(day);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl grid-cols-[minmax(0,1fr)]">{day ? <AddItemForm key={day.id} itineraryId={itineraryId} days={days} initialDay={day} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function AddItemForm({ itineraryId, days, initialDay, onDone }: { itineraryId: string; days: ItineraryDay[]; initialDay: ItineraryDay; onDone: () => void }) {
  const [tab, setTab] = useState<TabValue>("favorites");
  const [selected, setSelected] = useState<Pick | null>(null);
  const mutation = useCreateItineraryItemMutation(itineraryId);
  const isNote = tab === "note";
  const form = useForm<ItineraryItemFormValues>({
    resolver: zodResolver(itineraryItemFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { isNote: false, dayId: initialDay.id, targetId: null, reservationId: null, startTime: "", endTime: "", note: "" },
  });
  const { errors } = form.formState;

  function choose(pick: Pick | null) {
    setSelected(pick);
    form.setValue("targetId", pick?.targetId ?? null, { shouldValidate: form.formState.isSubmitted });
    form.setValue("reservationId", pick?.reservationId ?? null);
  }

  const submit = form.handleSubmit((values) => {
    const times = { startTime: values.startTime || null, endTime: values.endTime || null };
    const input =
      values.isNote || !selected
        ? { kind: "note" as const, note: values.note, ...times }
        : { kind: selected.kind, targetId: selected.targetId, reservationId: values.reservationId, note: values.note || null, ...times };
    mutation.mutate(
      { dayId: values.dayId, input },
      {
        onSuccess: onDone,
        onError: (error) => {
          applyApiError(error, form.setError, ["startTime", "endTime", "note", "targetId", "reservationId"]);
        },
      },
    );
  });

  const fieldErrorMessage = errors.targetId?.message ?? errors.reservationId?.message ?? null;
  const apiError = fieldErrorMessage ?? (mutation.isError && !Object.keys(errors).length ? errorMessage(mutation.error) : null);

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-5" noValidate>
      <DialogHeader>
        <DialogTitle>Adicionar atividade</DialogTitle>
        <DialogDescription>Escolha algo dos favoritos, busque no catálogo, traga uma reserva ou escreva uma anotação.</DialogDescription>
      </DialogHeader>
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as TabValue);
          choose(null);
          form.setValue("isNote", value === "note");
          form.clearErrors();
        }}
      >
        <TabsList aria-label="Origem da atividade" className="grid w-full grid-cols-4">
          <TabsTrigger value="favorites" className="px-1 text-[0.95rem] sm:px-4 sm:text-base">
            <Heart aria-hidden="true" className="size-4 max-sm:hidden" />
            Favoritos
          </TabsTrigger>
          <TabsTrigger value="search" className="px-1 text-[0.95rem] sm:px-4 sm:text-base">
            <Search aria-hidden="true" className="size-4 max-sm:hidden" />
            Buscar
          </TabsTrigger>
          <TabsTrigger value="reservations" className="px-1 text-[0.95rem] sm:px-4 sm:text-base">
            <Ticket aria-hidden="true" className="size-4 max-sm:hidden" />
            Reservas
          </TabsTrigger>
          <TabsTrigger value="note" className="px-1 text-[0.95rem] sm:px-4 sm:text-base">
            <StickyNote aria-hidden="true" className="size-4 max-sm:hidden" />
            Anotação
          </TabsTrigger>
        </TabsList>
        <div className="mt-4 max-h-[40dvh] overflow-y-auto pr-1">
          <TabsContent value="favorites">
            <FavoritesTab active={tab === "favorites"} selected={selected} onSelect={choose} />
          </TabsContent>
          <TabsContent value="search">
            <SearchTab active={tab === "search"} selected={selected} onSelect={choose} />
          </TabsContent>
          <TabsContent value="reservations">
            <ReservationsTab selected={selected} onSelect={choose} />
          </TabsContent>
          <TabsContent value="note">
            <FormField label="Anotação" required error={errors.note?.message}>
              {(control) => (
                <Textarea {...control} {...form.register("note")} rows={4} maxLength={1000} placeholder="Ex.: Levar casaco, a serra esfria à noite." />
              )}
            </FormField>
          </TabsContent>
        </div>
      </Tabs>

      <div className="grid gap-4 border-t border-dashed border-cream-500 pt-4 sm:grid-cols-3">
        <FormField label="Dia" className="sm:col-span-1" error={errors.dayId?.message}>
          {(control) => (
            <Controller
              control={form.control}
              name="dayId"
              render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id={control.id} aria-describedby={control["aria-describedby"]}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {days.map((entry) => (
                  <SelectItem key={entry.id} value={entry.id}>
                    {dayLabel(entry.dayNumber, entry.date)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
              )}
            />
          )}
        </FormField>
        <FormField label="Início" error={errors.startTime?.message}>
          {(control) => <Input {...control} type="time" {...form.register("startTime")} />}
        </FormField>
        <FormField label="Fim" error={errors.endTime?.message}>
          {(control) => <Input {...control} type="time" {...form.register("endTime")} />}
        </FormField>
        {!isNote ? (
          <FormField label="Observação" hint="Opcional." className="sm:col-span-3" error={errors.note?.message}>
            {(control) => <Input {...control} {...form.register("note")} maxLength={1000} placeholder="Ex.: Pedir quarto com vista" />}
          </FormField>
        ) : null}
      </div>

      <FormAlert message={apiError} />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={mutation.isPending} loadingText="Adicionando…">
          Adicionar ao roteiro
        </Button>
      </DialogFooter>
    </form>
  );
}
