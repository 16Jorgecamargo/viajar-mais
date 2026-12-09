"use client";

import { Download, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { toIsoDate } from "@/lib/format";
import { hardNavigate } from "@/lib/navigation";
import { useDeleteAccountMutation, useExportDataMutation } from "../hooks";

const CONFIRM_WORD = "EXCLUIR";

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportDataAction() {
  const exportData = useExportDataMutation();
  const run = () =>
    exportData.mutate(undefined, {
      onSuccess: (blob) => {
        downloadBlob(blob, `viajar-meus-dados-${toIsoDate(new Date())}.json`);
        toast.success("Arquivo com seus dados baixado.");
      },
    });
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-[1.04rem] font-semibold text-forest-900">Baixar meus dados</p>
        <p className="text-[0.96rem] text-ink-soft">Um arquivo JSON com perfil, interesses, notificações e demais registros ligados à sua conta.</p>
      </div>
      <Button variant="paper" onClick={run} loading={exportData.isPending} loadingText="Preparando…" className="shrink-0">
        <Download aria-hidden="true" />
        Baixar arquivo
      </Button>
    </div>
  );
}

export function DeleteAccountAction() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const remove = useDeleteAccountMutation();
  const confirmed = typed.trim() === CONFIRM_WORD;

  const onOpenChange = (next: boolean) => {
    if (remove.isPending) return;
    setOpen(next);
    if (!next) {
      setTyped("");
      setError(null);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!confirmed) {
      setError(`Digite ${CONFIRM_WORD} para confirmar.`);
      return;
    }
    remove.mutate(undefined, {
      onSuccess: () => hardNavigate("/"),
      onError: (mutationError) => setError(errorMessage(mutationError)),
    });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-[1.04rem] font-semibold text-danger-700">Excluir minha conta</p>
        <p className="text-[0.96rem] text-ink-soft">Seus dados pessoais são anonimizados e você sai de todos os dispositivos. Não dá para desfazer.</p>
      </div>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button variant="destructive" className="shrink-0">
            <Trash2 aria-hidden="true" />
            Excluir conta
          </Button>
        </DialogTrigger>
        <DialogContent>
          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>Excluir sua conta?</DialogTitle>
              <DialogDescription>
                Nome, e-mail, telefone, foto e interesses serão anonimizados. Reservas já pagas continuam registradas para os parceiros, sem identificar você.
              </DialogDescription>
            </DialogHeader>
            <FormAlert message={error} />
            <FormField label={<>Digite <strong className="font-semibold text-danger-700">{CONFIRM_WORD}</strong> para confirmar</>}>
              {(control) => (
                <Input
                  {...control}
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value);
                    setError(null);
                  }}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              )}
            </FormField>
            <DialogFooter>
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={remove.isPending}>
                Manter conta
              </Button>
              <Button type="submit" variant="destructive" disabled={!confirmed} loading={remove.isPending} loadingText="Excluindo…">
                Excluir definitivamente
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
