"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { itineraryItemFormSchema, type ItineraryItem, type ItineraryItemFormValues } from "@viajar/contracts";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { reservationStatusMeta } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateItineraryItemMutation } from "@/features/itineraries/hooks";
import { useReservationsQuery } from "@/features/reservations/hooks";
import { errorMessage } from "@/lib/api-error";
import { applyApiError } from "@/lib/form-errors";
import { formatCents, formatDate } from "@/lib/format";

const noReservation = "none";

interface EditItemDialogProps {
  itineraryId: string;
  item: ItineraryItem | null;
  onOpenChange: (open: boolean) => void;
}

export function EditItemDialog({ itineraryId, item, onOpenChange }: EditItemDialogProps) {
  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent>{item ? <EditItemForm key={item.id} itineraryId={itineraryId} item={item} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function ReservationPicker({ item, value, onChange, error }: { item: ItineraryItem; value: string; onChange: (value: string) => void; error?: string }) {
  const query = useReservationsQuery({ page: 1, pageSize: 50 });
  const options = useMemo(
    () => (query.data?.data ?? []).filter((reservation) => reservation.listing.id === item.targetId && reservation.status !== "cancelled"),
    [item.targetId, query.data],
  );
  const kindLabel = item.kind === "accommodation" ? "hospedagem" : "experiência";
  return (
    <FormField
      label="Reserva vinculada"
      error={error}
      hint={
        query.isSuccess && options.length === 0 && !item.reservation
          ? `Você ainda não tem reserva ativa desta ${kindLabel}. Reserve pela página dela e volte para vincular.`
          : "O valor da reserva passa a contar como reservado no resumo do roteiro."
      }
    >
      {(control) =>
        query.isPending ? (
          <Skeleton className="h-12 w-full rounded-field" />
        ) : query.isError ? (
          <p className="text-[0.95rem] text-danger-600">
            Não conseguimos carregar suas reservas.{" "}
            <button type="button" className="font-semibold underline underline-offset-2" onClick={() => query.refetch()}>
              Tentar de novo
            </button>
          </p>
        ) : (
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger id={control.id} aria-describedby={control["aria-describedby"]} aria-invalid={control["aria-invalid"]}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={noReservation}>Sem reserva vinculada</SelectItem>
              {item.reservation && !options.some((option) => option.id === item.reservation?.id) ? (
                <SelectItem value={item.reservation.id}>
                  {item.reservation.code} · {reservationStatusMeta[item.reservation.status].label}
                </SelectItem>
              ) : null}
              {options.map((reservation) => (
                <SelectItem key={reservation.id} value={reservation.id}>
                  {reservation.code} · {reservation.checkIn ? formatDate(reservation.checkIn, "d MMM") : reservation.startsAt ? formatDate(reservation.startsAt, "d MMM HH:mm") : ""} ·{" "}
                  {formatCents(reservation.totalCents)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }
    </FormField>
  );
}

function EditItemForm({ itineraryId, item, onDone }: { itineraryId: string; item: ItineraryItem; onDone: () => void }) {
  const isNote = item.kind === "note";
  const mutation = useUpdateItineraryItemMutation(itineraryId);
  const form = useForm<ItineraryItemFormValues>({
    resolver: zodResolver(itineraryItemFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      isNote,
      dayId: item.dayId,
      targetId: item.targetId ?? null,
      reservationId: item.reservation?.id ?? null,
      startTime: item.startTime?.slice(0, 5) ?? "",
      endTime: item.endTime?.slice(0, 5) ?? "",
      note: item.note ?? "",
    },
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit((values) => {
    mutation.mutate(
      {
        dayId: item.dayId,
        itemId: item.id,
        input: {
          startTime: values.startTime || null,
          endTime: values.endTime || null,
          note: values.note || null,
          ...(isNote ? {} : { reservationId: values.reservationId }),
        },
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          applyApiError(error, form.setError, ["startTime", "endTime", "note", "reservationId"]);
        },
      },
    );
  });

  const hasFieldErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <DialogHeader>
        <DialogTitle>{isNote ? "Editar anotação" : "Editar atividade"}</DialogTitle>
        <DialogDescription>{isNote ? "Ajuste o texto e o horário." : (item.target?.name ?? "Ajuste horário, observação e reserva.")}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Início" error={errors.startTime?.message}>
          {(control) => <Input {...control} type="time" {...form.register("startTime")} />}
        </FormField>
        <FormField label="Fim" error={errors.endTime?.message}>
          {(control) => <Input {...control} type="time" {...form.register("endTime")} />}
        </FormField>
      </div>
      <FormField label={isNote ? "Anotação" : "Observação"} required={isNote} error={errors.note?.message}>
        {(control) => <Textarea {...control} rows={isNote ? 4 : 2} maxLength={1000} {...form.register("note")} />}
      </FormField>
      {isNote ? null : (
        <Controller
          control={form.control}
          name="reservationId"
          render={({ field }) => (
            <ReservationPicker
              item={item}
              value={field.value ?? noReservation}
              onChange={(value) => field.onChange(value === noReservation ? null : value)}
              error={errors.reservationId?.message}
            />
          )}
        />
      )}
      <FormAlert message={mutation.isError && !hasFieldErrors ? errorMessage(mutation.error) : null} />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={mutation.isPending} loadingText="Salvando…">
          Salvar alterações
        </Button>
      </DialogFooter>
    </form>
  );
}
