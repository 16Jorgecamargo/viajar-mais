"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { rejectPartnerSchema, type AdminPartner, type RejectPartnerInput } from "@viajar/contracts";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { useRejectPartnerMutation } from "../hooks";

const REASON_LIMIT = 500;

interface RejectPartnerDialogProps {
  partner: AdminPartner | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRejected: (partner: AdminPartner) => void;
}

export function RejectPartnerDialog({ partner, open, onOpenChange, onRejected }: RejectPartnerDialogProps) {
  const reject = useRejectPartnerMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors },
  } = useForm<RejectPartnerInput>({ resolver: zodResolver(rejectPartnerSchema), defaultValues: { reason: "" } });
  const reasonLength = (useWatch({ control, name: "reason" }) ?? "").length;

  const close = (next: boolean) => {
    if (reject.isPending) return;
    if (!next) {
      reset();
      setFormError(null);
    }
    onOpenChange(next);
  };

  const onSubmit = handleSubmit((values) => {
    if (!partner) return;
    setFormError(null);
    reject.mutate(
      { id: partner.id, input: values },
      {
        onSuccess: (updated) => {
          toast.success(`Solicitação de ${updated.tradeName} recusada. ${updated.applicant.name} foi avisado.`);
          reset();
          onRejected(updated);
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["reason"])),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Recusar solicitação</DialogTitle>
            <DialogDescription>
              {partner ? (
                <>
                  O motivo será enviado para <strong className="font-semibold text-forest-900">{partner.applicant.name}</strong> por notificação e e-mail. Seja claro sobre o que precisa mudar.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <FormAlert message={formError} />
          <FormField
            label="Motivo da recusa"
            error={errors.reason?.message}
            required
            labelAside={<span className={reasonLength > REASON_LIMIT ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"}>{reasonLength}/{REASON_LIMIT}</span>}
          >
            {(control) => <Textarea {...control} {...register("reason")} rows={4} placeholder="Ex.: o CNPJ informado não corresponde ao nome comercial." />}
          </FormField>
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)} disabled={reject.isPending}>
              Voltar
            </Button>
            <Button type="submit" variant="destructive" loading={reject.isPending} loadingText="Recusando…">
              Recusar solicitação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
