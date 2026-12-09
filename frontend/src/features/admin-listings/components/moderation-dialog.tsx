"use client";

import type { AdminListing } from "@viajar/contracts";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import type { ModerationAction } from "../api";
import { useModerateListingMutation } from "../hooks";

interface ModerationDialogProps {
  listing: Pick<AdminListing, "id" | "type" | "name"> | null;
  action: ModerationAction | null;
  onClose: () => void;
  onDone: () => void;
}

const copy: Record<ModerationAction, { title: string; confirm: string; pending: string; tone: "danger" | "default"; success: (name: string) => string }> = {
  approve: { title: "Aprovar anúncio", confirm: "Aprovar e publicar", pending: "Aprovando…", tone: "default", success: (name) => `${name} foi aprovado e já aparece para os viajantes.` },
  reject: { title: "Recusar anúncio", confirm: "Recusar anúncio", pending: "Recusando…", tone: "danger", success: (name) => `${name} foi recusado. O parceiro recebeu o motivo.` },
  suspend: { title: "Suspender anúncio", confirm: "Suspender anúncio", pending: "Suspendendo…", tone: "danger", success: (name) => `${name} foi suspenso e saiu das buscas.` },
  reinstate: { title: "Reativar anúncio", confirm: "Reativar anúncio", pending: "Reativando…", tone: "default", success: (name) => `${name} voltou a ser publicado.` },
};

function describe(action: ModerationAction, name: string) {
  const strong = <strong className="font-semibold text-forest-900">{name}</strong>;
  if (action === "approve") return <p>{strong} será publicado e o parceiro será avisado. Confira fotos, preços e descrição antes de aprovar.</p>;
  if (action === "reject") return <p>{strong} volta para o parceiro com o motivo abaixo. Diga com clareza o que precisa mudar.</p>;
  if (action === "suspend") return <p>{strong} deixa de aparecer nas buscas e não recebe novas reservas. Reservas já feitas continuam valendo.</p>;
  return <p>{strong} volta a aparecer nas buscas e a receber reservas.</p>;
}

export function ModerationDialog({ listing, action, onClose, onDone }: ModerationDialogProps) {
  const moderate = useModerateListingMutation();
  const current = action ? copy[action] : null;
  const needsReason = action === "reject" || action === "suspend";

  return (
    <ConfirmDialog
      key={`${listing?.id ?? "none"}-${action ?? "none"}`}
      open={Boolean(listing && action)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={current?.title ?? ""}
      description={listing && action ? describe(action, listing.name) : null}
      confirmLabel={current?.confirm ?? ""}
      pendingLabel={current?.pending}
      tone={current?.tone}
      pending={moderate.isPending}
      reason={
        needsReason
          ? {
              label: action === "reject" ? "Motivo da recusa" : "Motivo da suspensão",
              placeholder: action === "reject" ? "Ex.: as fotos não mostram os quartos anunciados." : "Ex.: denúncias de cobrança fora da plataforma em apuração.",
              minLength: 5,
              maxLength: 500,
              required: true,
            }
          : undefined
      }
      onConfirm={(reason) => {
        if (!listing || !action) return;
        moderate.mutate(
          { type: listing.type, id: listing.id, action, input: needsReason ? { reason } : undefined },
          {
            onSuccess: () => {
              toast.success(copy[action].success(listing.name));
              onDone();
            },
          },
        );
      }}
    />
  );
}
