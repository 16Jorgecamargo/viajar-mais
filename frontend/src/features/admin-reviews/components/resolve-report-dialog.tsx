"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { resolveReviewReportSchema, type ResolveReviewReportInput, type ReviewReportView } from "@viajar/contracts";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { RadioChoice, RadioGroup } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api-error";
import { useResolveReviewReportMutation } from "../hooks";

const NOTE_LIMIT = 500;

interface ResolveReportDialogProps {
  report: ReviewReportView | null;
  onOpenChange: (open: boolean) => void;
}

export function ResolveReportDialog({ report, onOpenChange }: ResolveReportDialogProps) {
  const resolve = useResolveReviewReportMutation();
  const form = useForm<ResolveReviewReportInput>({
    resolver: zodResolver(resolveReviewReportSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { action: "hide", note: "" },
  });
  const action = useWatch({ control: form.control, name: "action" });
  const noteLength = (useWatch({ control: form.control, name: "note" }) ?? "").length;

  const close = (open: boolean) => {
    if (resolve.isPending) return;
    if (!open) {
      form.reset();
      resolve.reset();
    }
    onOpenChange(open);
  };

  const submit = form.handleSubmit((values) => {
    if (!report) return;
    resolve.mutate(
      { id: report.id, input: { action: values.action, ...(values.note ? { note: values.note } : {}) } },
      {
        onSuccess: () => {
          toast.success(values.action === "hide" ? "Avaliação ocultada e denúncia resolvida." : "Avaliação mantida e denúncia arquivada.");
          close(false);
        },
      },
    );
  });

  return (
    <Dialog open={Boolean(report)} onOpenChange={close}>
      <DialogContent>
        <form noValidate className="flex flex-col gap-5" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Resolver denúncia</DialogTitle>
            <DialogDescription>
              {report ? (
                <>
                  Avaliação de <strong className="font-semibold text-forest-900">{report.review.author.name}</strong> sobre {report.review.listing.name}. Quem denunciou e o autor serão avisados da decisão.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <FormAlert message={resolve.isError ? errorMessage(resolve.error) : null} />
          <Controller
            control={form.control}
            name="action"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={(value) => field.onChange(value === "keep" ? "keep" : "hide")} aria-label="Decisão" className="flex flex-col gap-2">
                <RadioChoice value="hide" label="Ocultar avaliação" description="A avaliação deixa de aparecer no anúncio e não conta na nota média." />
                <RadioChoice value="keep" label="Manter avaliação" description="A denúncia é arquivada e a avaliação continua publicada." />
              </RadioGroup>
            )}
          />
          <FormField label="Observação interna" error={form.formState.errors.note?.message} hint={`${noteLength}/${NOTE_LIMIT} caracteres. Opcional.`}>
            {(control) => (
              <Textarea {...control} rows={3} {...form.register("note")} placeholder="Ex.: linguagem ofensiva contra a equipe da pousada." />
            )}
          </FormField>
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)} disabled={resolve.isPending}>
              Voltar
            </Button>
            <Button type="submit" variant={action === "hide" ? "destructive" : "secondary"} loading={resolve.isPending} loadingText="Salvando…">
              {action === "hide" ? "Ocultar avaliação" : "Manter avaliação"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
