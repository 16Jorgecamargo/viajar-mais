"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cancelReservationSchema, type CancelReservationInput, type ReservationDetail } from "@viajar/contracts";
import { XCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCancellationPreviewQuery, useCancelReservationMutation } from "@/features/reservations/hooks";
import { errorMessage } from "@/lib/api-error";
import { formatCents } from "@/lib/format";

export function CancelReservationDialog({ reservation }: { reservation: ReservationDetail }) {
  const [open, setOpen] = useState(false);
  const preview = useCancellationPreviewQuery(reservation.code, open);
  const mutation = useCancelReservationMutation(reservation.code);
  const form = useForm<CancelReservationInput>({ resolver: zodResolver(cancelReservationSchema), defaultValues: { reason: "" } });

  const submit = form.handleSubmit((values) => {
    mutation.mutate(values, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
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
        <Button variant="ghost" className="text-danger-700 hover:bg-danger-100">
          <XCircle aria-hidden="true" />
          Cancelar reserva
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancelar a reserva {reservation.code}?</DialogTitle>
          <DialogDescription>Confira quanto volta para você antes de confirmar. O cancelamento não pode ser desfeito.</DialogDescription>
        </DialogHeader>
        {preview.isPending ? (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Calculando reembolso">
            <Skeleton className="h-20 w-full rounded-field" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : preview.isError ? (
          <FormAlert message={`Não conseguimos calcular o reembolso: ${errorMessage(preview.error)}`} />
        ) : (
          <div className="flex flex-col gap-3">
            <dl className="grid grid-cols-3 gap-2 rounded-field border border-dashed border-cream-500 bg-cream-50 px-4 py-3 text-center">
              <div>
                <dt className="text-[0.82rem] text-ink-muted">Pago</dt>
                <dd className="font-semibold tabular-nums text-forest-900">{formatCents(preview.data.paidCents)}</dd>
              </div>
              <div>
                <dt className="text-[0.82rem] text-ink-muted">Reembolso</dt>
                <dd className="font-semibold tabular-nums text-forest-900">{preview.data.refundPercent}%</dd>
              </div>
              <div>
                <dt className="text-[0.82rem] text-ink-muted">Você recebe</dt>
                <dd className="font-serif text-lg font-bold tabular-nums text-moss-700">{formatCents(preview.data.refundCents)}</dd>
              </div>
            </dl>
            <p className="text-[0.95rem] text-ink-soft">{preview.data.explanation}</p>
          </div>
        )}
        <form id="cancel-reservation-form" onSubmit={submit} noValidate className="flex flex-col gap-3">
          <FormField label="Motivo do cancelamento" required error={form.formState.errors.reason?.message} hint="Ajuda o parceiro a entender e melhorar.">
            {(control) => <Textarea {...control} {...form.register("reason")} rows={3} maxLength={500} placeholder="Ex.: mudança de planos na data da viagem" />}
          </FormField>
          <FormAlert message={mutation.isError ? errorMessage(mutation.error) : null} />
        </form>
        <DialogFooter>
          <Button variant="paper" onClick={() => setOpen(false)}>
            Manter reserva
          </Button>
          <Button type="submit" form="cancel-reservation-form" variant="destructive" loading={mutation.isPending} loadingText="Cancelando…" disabled={preview.isPending}>
            Confirmar cancelamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
