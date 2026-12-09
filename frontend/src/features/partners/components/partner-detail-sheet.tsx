"use client";

import type { AdminPartner } from "@viajar/contracts";
import { Check, Mail, Phone, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { errorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { formatPhoneBR } from "@/lib/phone";
import { useApprovePartnerMutation } from "../hooks";
import { documentKindLabel, formatPartnerDocument, partnerKindLabels, partnerStatusMeta } from "../partner-format";
import { RejectPartnerDialog } from "./reject-partner-dialog";

interface PartnerDetailSheetProps {
  partner: AdminPartner | null;
  onOpenChange: (open: boolean) => void;
  onReviewed: (partner: AdminPartner) => void;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[0.9rem] text-ink-muted">{label}</dt>
      <dd className="text-[1rem] font-medium text-forest-900">{children}</dd>
    </div>
  );
}

export function PartnerDetailSheet({ partner, onOpenChange, onReviewed }: PartnerDetailSheetProps) {
  const approve = useApprovePartnerMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const pending = partner?.status === "pending";

  const runApprove = () => {
    if (!partner) return;
    approve.mutate(partner.id, {
      onSuccess: (updated) => {
        setConfirmOpen(false);
        toast.success(`Parceria de ${updated.tradeName} aprovada. ${updated.applicant.name} já pode publicar anúncios.`);
        onReviewed(updated);
      },
      onError: (error) => {
        setConfirmOpen(false);
        toast.error(errorMessage(error));
      },
    });
  };

  return (
    <>
      <Sheet open={Boolean(partner)} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[min(32rem,94vw)] overflow-y-auto">
          {partner ? (
            <div className="flex min-h-full flex-col">
              <div className="relief-forest px-6 pb-6 pt-8 text-cream-200" data-surface="dark">
                <Badge tone={partnerStatusMeta[partner.status].tone}>{partnerStatusMeta[partner.status].label}</Badge>
                <SheetTitle className="mt-3 pr-8 font-display text-[1.9rem] leading-tight text-cream-100">{partner.tradeName}</SheetTitle>
                <SheetDescription className="mt-1 text-[1rem] text-ink-on-dark-muted">
                  {partnerKindLabels[partner.kind]} · enviada em {formatDateTime(partner.createdAt)}
                </SheetDescription>
              </div>
              <div className="flex flex-1 flex-col gap-6 px-6 py-6">
                <section aria-label="Solicitante" className="flex items-center gap-3 rounded-field border border-cream-500 bg-cream-50 p-3">
                  <Avatar name={partner.applicant.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-forest-900">{partner.applicant.name}</p>
                    <a href={`mailto:${partner.applicant.email}`} className="inline-flex items-center gap-1.5 truncate text-[0.95rem] text-petrol-700 underline decoration-petrol-700/40 underline-offset-4">
                      <Mail aria-hidden="true" className="size-3.5" />
                      {partner.applicant.email}
                    </a>
                  </div>
                </section>
                <dl className="grid grid-cols-2 gap-4">
                  <DetailRow label={documentKindLabel(partner.document)}>{formatPartnerDocument(partner.document)}</DetailRow>
                  <DetailRow label="Telefone">
                    <a href={`tel:${partner.phone.replace(/\D/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-terracotta-700">
                      <Phone aria-hidden="true" className="size-3.5" />
                      {formatPhoneBR(partner.phone)}
                    </a>
                  </DetailRow>
                  <DetailRow label="Tipo">{partnerKindLabels[partner.kind]}</DetailRow>
                  <DetailRow label="Analisada em">{partner.reviewedAt ? formatDateTime(partner.reviewedAt) : "Aguardando análise"}</DetailRow>
                </dl>
                <div className="flex flex-col gap-2">
                  <h3 className="text-[0.9rem] text-ink-muted">Sobre o negócio</h3>
                  <p className="whitespace-pre-line rounded-field border border-dashed border-cream-600 bg-cream-50/70 p-4 text-[1rem] leading-relaxed text-ink">{partner.description}</p>
                </div>
                {partner.rejectionReason ? (
                  <div className="rounded-field border-l-4 border-danger-600 bg-danger-100 px-4 py-3">
                    <p className="text-[0.9rem] font-semibold text-danger-700">Motivo da recusa</p>
                    <p className="text-[1rem] text-ink">{partner.rejectionReason}</p>
                  </div>
                ) : null}
              </div>
              {pending ? (
                <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-cream-500 bg-cream-100/95 px-6 py-4 backdrop-blur-sm sm:flex-row sm:justify-end">
                  <Button variant="paper" onClick={() => setRejectOpen(true)}>
                    <X aria-hidden="true" />
                    Recusar
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
                    <Check aria-hidden="true" />
                    Aprovar parceria
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
      <Dialog open={confirmOpen} onOpenChange={(next) => !approve.isPending && setConfirmOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovar {partner?.tradeName}?</DialogTitle>
            <DialogDescription>
              {partner?.applicant.name} ganha acesso à área do parceiro para cadastrar {partner?.kind === "lodging" ? "hospedagens" : "experiências"} e recebe um aviso por notificação e e-mail.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={approve.isPending}>
              Voltar
            </Button>
            <Button variant="secondary" onClick={runApprove} loading={approve.isPending} loadingText="Aprovando…">
              Confirmar aprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <RejectPartnerDialog
        partner={partner}
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        onRejected={(updated) => {
          setRejectOpen(false);
          onReviewed(updated);
        }}
      />
    </>
  );
}
