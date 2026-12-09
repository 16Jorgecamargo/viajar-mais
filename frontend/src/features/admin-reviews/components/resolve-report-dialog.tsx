"use client";

import type { ReviewReportView } from "@viajar/contracts";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, FormAlert } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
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
  const [action, setAction] = useState<"hide" | "keep">("hide");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const noteId = useId();
  const noteErrorId = useId();
  const tooLong = note.length > NOTE_LIMIT;

  const close = (open: boolean) => {
    if (resolve.isPending) return;
    if (!open) {
      setAction("hide");
      setNote("");
      setFormError(null);
    }
    onOpenChange(open);
  };

  const submit = () => {
    if (!report || tooLong) return;
    setFormError(null);
    const trimmed = note.trim();
    resolve.mutate(
      { id: report.id, input: { action, ...(trimmed ? { note: trimmed } : {}) } },
      {
        onSuccess: () => {
          toast.success(action === "hide" ? "Avaliação ocultada e denúncia resolvida." : "Avaliação mantida e denúncia arquivada.");
          close(false);
        },
        onError: (error) => setFormError(errorMessage(error)),
      },
    );
  };

  return (
    <Dialog open={Boolean(report)} onOpenChange={close}>
      <DialogContent>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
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
          <FormAlert message={formError} />
          <RadioGroup value={action} onValueChange={(value) => setAction(value === "keep" ? "keep" : "hide")} aria-label="Decisão" className="flex flex-col gap-2">
            <RadioChoice value="hide" label="Ocultar avaliação" description="A avaliação deixa de aparecer no anúncio e não conta na nota média." />
            <RadioChoice value="keep" label="Manter avaliação" description="A denúncia é arquivada e a avaliação continua publicada." />
          </RadioGroup>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor={noteId}>Observação interna</Label>
              <span className={tooLong ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"}>
                {note.length}/{NOTE_LIMIT}
              </span>
            </div>
            <Textarea
              id={noteId}
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Opcional. Ex.: linguagem ofensiva contra a equipe da pousada."
              aria-invalid={tooLong || undefined}
              aria-describedby={tooLong ? noteErrorId : undefined}
            />
            <FieldError id={noteErrorId} message={tooLong ? `Use no máximo ${NOTE_LIMIT} caracteres.` : undefined} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)} disabled={resolve.isPending}>
              Voltar
            </Button>
            <Button type="submit" variant={action === "hide" ? "destructive" : "secondary"} loading={resolve.isPending} loadingText="Salvando…" disabled={tooLong}>
              {action === "hide" ? "Ocultar avaliação" : "Manter avaliação"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
