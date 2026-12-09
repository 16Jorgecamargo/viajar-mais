"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ReasonConfig {
  label: string;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  required?: boolean;
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  tone?: "danger" | "default";
  pending?: boolean;
  reason?: ReasonConfig;
  onConfirm: (reason: string) => void;
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, pendingLabel, tone = "danger", pending, reason, onConfirm }: ConfirmDialogProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | undefined>();
  const fieldId = useId();
  const errorId = useId();
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setText("");
      setError(undefined);
    }
  }

  const close = (next: boolean) => {
    if (pending) return;
    if (!next) {
      setText("");
      setError(undefined);
    }
    onOpenChange(next);
  };

  const submit = () => {
    const value = text.trim();
    if (reason) {
      const min = reason.minLength ?? (reason.required ? 1 : 0);
      if (value.length < min) {
        setError(min > 1 ? `Escreva pelo menos ${min} caracteres.` : "Preencha este campo.");
        return;
      }
      if (reason.maxLength && value.length > reason.maxLength) {
        setError(`Use no máximo ${reason.maxLength} caracteres.`);
        return;
      }
    }
    setError(undefined);
    onConfirm(value);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription asChild>
              <div>{description}</div>
            </DialogDescription>
          </DialogHeader>
          {reason ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <Label htmlFor={fieldId}>
                  {reason.label}
                  {reason.required ? <span aria-hidden="true" className="ml-0.5 text-terracotta-700">*</span> : null}
                </Label>
                {reason.maxLength ? (
                  <span className={text.length > reason.maxLength ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"}>
                    {text.length}/{reason.maxLength}
                  </span>
                ) : null}
              </div>
              <Textarea
                id={fieldId}
                rows={4}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={reason.placeholder}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                aria-required={reason.required || undefined}
              />
              <FieldError id={errorId} message={error} />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)} disabled={pending}>
              Voltar
            </Button>
            <Button type="submit" variant={tone === "danger" ? "destructive" : "secondary"} loading={pending} loadingText={pendingLabel}>
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
