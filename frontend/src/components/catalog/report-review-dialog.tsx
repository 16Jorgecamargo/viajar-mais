"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { reportReviewSchema, type ReportReviewInput } from "@viajar/contracts";
import { Flag } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { useReportReviewMutation } from "@/features/reviews/hooks";
import { errorMessage } from "@/lib/api-error";
import { applyApiError } from "@/lib/form-errors";

export function ReportReviewDialog({ reviewId, authorName }: { reviewId: string; authorName: string }) {
  const [open, setOpen] = useState(false);
  const mutation = useReportReviewMutation(reviewId);
  const form = useForm<ReportReviewInput>({
    resolver: zodResolver(reportReviewSchema),
    defaultValues: { reason: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const submit = form.handleSubmit((values) => {
    mutation.mutate(values, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
      },
      onError: (error) => {
        applyApiError(error, form.setError, ["reason"]);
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
        <Button variant="ghost" size="sm" className="text-ink-muted hover:text-danger-700">
          <Flag aria-hidden="true" />
          Denunciar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Denunciar a avaliação de {authorName}</DialogTitle>
          <DialogDescription>
            Use quando o texto for ofensivo, falso ou não tiver relação com a hospedagem. A equipe Viajar+ analisa cada denúncia.
          </DialogDescription>
        </DialogHeader>
        <form id={`report-review-${reviewId}`} onSubmit={submit} noValidate className="flex flex-col gap-3">
          <FormField label="Motivo" required error={form.formState.errors.reason?.message}>
            {(control) => (
              <Textarea {...control} {...form.register("reason")} rows={3} maxLength={500} placeholder="Ex.: comentário com ofensas pessoais" />
            )}
          </FormField>
          <FormAlert message={mutation.isError ? errorMessage(mutation.error) : null} />
        </form>
        <DialogFooter>
          <Button variant="paper" onClick={() => setOpen(false)}>
            Voltar
          </Button>
          <Button type="submit" form={`report-review-${reviewId}`} variant="destructive" loading={mutation.isPending} loadingText="Enviando…">
            Enviar denúncia
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
