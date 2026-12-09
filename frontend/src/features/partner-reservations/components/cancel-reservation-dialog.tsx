"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cancelReservationSchema, type CancelReservationInput, type ReservationSummary } from "@viajar/contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { formatCents } from "@/lib/format";
import { useCancelPartnerReservationMutation } from "../hooks";

function CancelForm({ reservation, onDone }: { reservation: ReservationSummary; onDone: () => void }) {
  const cancel = useCancelPartnerReservationMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CancelReservationInput>({ resolver: zodResolver(cancelReservationSchema), defaultValues: { reason: "" } });
  const submit = handleSubmit((values) => {
    setFormError(null);
    cancel.mutate(
      { code: reservation.code, input: values },
      {
        onSuccess: (detail) => {
          toast.success(detail.refundCents > 0 ? `Reserva ${detail.code} cancelada. ${formatCents(detail.refundCents)} voltam para o hóspede.` : `Reserva ${detail.code} cancelada.`);
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["reason"])),
      },
    );
  });
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Cancelar reserva">
      <div className="rounded-field border-l-4 border-orange-500 bg-warning-100 px-4 py-3 text-warning-800">
        <p className="font-semibold">Cancelamento feito pelo parceiro</p>
        <p className="text-[0.97rem]">
          Quando você cancela, o hóspede recebe o reembolso integral de tudo o que pagou, sem aplicar a política de cancelamento. Ele é avisado por notificação.
        </p>
      </div>
      <FormAlert message={formError} />
      <FormField label="Motivo do cancelamento" error={errors.reason?.message} required hint="O motivo aparece para o hóspede.">
        {(field) => <Textarea {...field} {...register("reason")} rows={3} maxLength={500} placeholder="Ex.: manutenção emergencial no chalé" />}
      </FormField>
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={cancel.isPending}>
          Manter reserva
        </Button>
        <Button type="submit" variant="destructive" loading={cancel.isPending} loadingText="Cancelando…">
          Cancelar e reembolsar
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CancelReservationDialog({ reservation, onOpenChange }: { reservation: ReservationSummary | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={Boolean(reservation)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancelar reserva {reservation?.code}?</DialogTitle>
          <DialogDescription>
            {reservation ? `${reservation.customer?.name ?? "Hóspede"} · ${reservation.listing.name} · ${formatCents(reservation.totalCents)}` : null}
          </DialogDescription>
        </DialogHeader>
        {reservation ? <CancelForm key={reservation.code} reservation={reservation} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
