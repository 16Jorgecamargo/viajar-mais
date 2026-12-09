"use client";

import type { ListingStatus } from "@viajar/contracts";
import { Check, Circle, CircleAlert, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/partner/confirm-dialog";
import { ListingStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { useDeleteListingMutation, useSubmitListingMutation } from "../hooks";
import type { ListingKind } from "../keys";
import { canSubmitListing, listingStatusExplanation } from "../listing-meta";

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  required: boolean;
  onSelect?: () => void;
}

interface ListingStatusPanelProps {
  kind: ListingKind;
  listingId: string;
  name: string;
  status: ListingStatus;
  rejectionReason: string | null;
  checklist: ChecklistItem[];
  listHref: string;
}

export function ListingStatusPanel({ kind, listingId, name, status, rejectionReason, checklist, listHref }: ListingStatusPanelProps) {
  const router = useRouter();
  const submit = useSubmitListingMutation(kind, listingId);
  const remove = useDeleteListingMutation(kind);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const explanation = listingStatusExplanation[status];
  const missing = checklist.filter((item) => item.required && !item.done);
  const submittable = canSubmitListing(status);

  return (
    <aside aria-label="Situação do anúncio" className="flex flex-col gap-4 lg:sticky lg:top-6">
      <section className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
        <div className="flex flex-col gap-2">
          <ListingStatusBadge status={status} className="self-start" />
          <h2 className="font-serif text-[1.25rem] font-bold leading-tight text-forest-900">{explanation.title}</h2>
          <p className="text-[0.97rem] text-ink-soft">{explanation.body}</p>
        </div>
        {status === "rejected" && rejectionReason ? (
          <div className="rounded-field border-l-4 border-danger-600 bg-danger-100 px-4 py-3">
            <p className="text-[0.9rem] font-semibold text-danger-700">Motivo da recusa</p>
            <p className="text-ink">{rejectionReason}</p>
          </div>
        ) : null}
        <ol className="flex flex-col gap-1 border-t border-dashed border-cream-500 pt-3" aria-label="Checklist do anúncio">
          {checklist.map((item) => {
            const Icon = item.done ? Check : item.required ? CircleAlert : Circle;
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full",
                    item.done ? "bg-moss-600 text-white" : item.required ? "bg-warning-100 text-warning-800" : "bg-cream-300 text-ink-muted",
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={3} />
                </span>
                <span className={cn("text-[0.97rem]", item.done ? "text-ink-soft" : "font-medium text-forest-900")}>{item.label}</span>
                <span className="sr-only">{item.done ? "concluído" : item.required ? "pendente, obrigatório" : "opcional"}</span>
              </>
            );
            return (
              <li key={item.id}>
                {item.onSelect ? (
                  <button type="button" onClick={item.onSelect} className="flex w-full items-center gap-3 rounded-field px-2 py-1.5 text-left transition-colors hover:bg-moss-100/60">
                    {content}
                  </button>
                ) : (
                  <div className="flex items-center gap-3 px-2 py-1.5">{content}</div>
                )}
              </li>
            );
          })}
        </ol>
        {submittable ? (
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              block
              disabled={missing.length > 0}
              onClick={() => {
                setSubmitError(null);
                setConfirmSubmit(true);
              }}
            >
              <Send aria-hidden="true" />
              Enviar para análise
            </Button>
            {missing.length > 0 ? (
              <p className="text-[0.92rem] text-ink-muted">Conclua os itens marcados para liberar o envio.</p>
            ) : null}
            {submitError ? (
              <p role="alert" className="text-[0.92rem] font-medium text-danger-700">
                {submitError}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
      <Button variant="ghost" className="self-start text-danger-700 hover:bg-danger-100" onClick={() => setConfirmDelete(true)}>
        <Trash2 aria-hidden="true" />
        Excluir anúncio
      </Button>

      <ConfirmDialog
        open={confirmSubmit}
        onOpenChange={setConfirmSubmit}
        title="Enviar para análise?"
        description="A equipe Viajar+ confere dados, fotos e política em até dois dias úteis. Você recebe uma notificação com o resultado e pode continuar editando enquanto isso."
        confirmLabel="Enviar para análise"
        pendingLabel="Enviando…"
        pending={submit.isPending}
        onConfirm={() =>
          submit.mutate(undefined, {
            onSuccess: () => {
              setConfirmSubmit(false);
              toast.success("Anúncio enviado para análise.");
            },
            onError: (error) => {
              setConfirmSubmit(false);
              setSubmitError(errorMessage(error));
            },
          })
        }
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Excluir ${name}?`}
        description="O anúncio sai da busca e da sua lista. Anúncios com reservas futuras ativas não podem ser excluídos."
        confirmLabel="Excluir anúncio"
        pendingLabel="Excluindo…"
        tone="danger"
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(listingId, {
            onSuccess: () => {
              setConfirmDelete(false);
              toast.success("Anúncio excluído.");
              router.replace(listHref);
            },
            onError: (error) => {
              setConfirmDelete(false);
              toast.error(errorMessage(error));
            },
          })
        }
      />
    </aside>
  );
}
