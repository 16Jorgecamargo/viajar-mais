"use client";

import type { PartnerProfile } from "@viajar/contracts";
import { ArrowRight, Hourglass, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Postmark, Stamp } from "@/components/art/stamp";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { useRefreshSessionMutation } from "@/features/auth/hooks";
import { cn } from "@/lib/cn";
import { formatDateTime, formatLongDate } from "@/lib/format";
import { hardNavigate } from "@/lib/navigation";
import { isPartner } from "@/lib/roles";
import { useSessionStore } from "@/stores/session";
import { useMyPartnerQuery } from "../hooks";
import { formatPartnerDocument, partnerKindLabels, partnerStatusMeta } from "../partner-format";
import { PartnerApplicationForm } from "./partner-application-form";

const LOGIN_HREF = `/entrar?next=${encodeURIComponent("/seja-parceiro")}`;
const SIGNUP_HREF = `/cadastro?next=${encodeURIComponent("/seja-parceiro")}`;

function PanelShell({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="paper-light relative overflow-hidden rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-8">
      <div className="mb-6 flex flex-col gap-1.5">
        <h2 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] leading-tight text-forest-900">{title}</h2>
        {description ? <p className="max-w-[60ch] text-[1.04rem] text-ink-soft">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="rounded-sheet border border-cream-500/70 bg-cream-50 p-8" aria-hidden="true">
      <Skeleton className="mb-4 h-9 w-2/3" />
      <SkeletonText lines={3} />
      <Skeleton className="mt-6 h-12 w-48 rounded-pill" />
    </div>
  );
}

function ApplicationSummary({ partner }: { partner: PartnerProfile }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-field border border-dashed border-cream-600 bg-cream-50/70 p-4 text-[0.98rem] sm:grid-cols-2">
      <div>
        <dt className="text-ink-muted">Nome comercial</dt>
        <dd className="font-semibold text-forest-900">{partner.tradeName}</dd>
      </div>
      <div>
        <dt className="text-ink-muted">Tipo</dt>
        <dd className="font-semibold text-forest-900">{partnerKindLabels[partner.kind]}</dd>
      </div>
      <div>
        <dt className="text-ink-muted">Documento</dt>
        <dd className="font-semibold text-forest-900">{formatPartnerDocument(partner.document)}</dd>
      </div>
      <div>
        <dt className="text-ink-muted">Enviada em</dt>
        <dd className="font-semibold text-forest-900">{formatLongDate(partner.createdAt)}</dd>
      </div>
    </dl>
  );
}

function ApprovedActions() {
  const user = useSessionStore((state) => state.user);
  const refresh = useRefreshSessionMutation();
  const hasRole = user ? isPartner(user.roles) : false;
  const goToPartnerArea = () => {
    if (hasRole) {
      hardNavigate("/parceiro");
      return;
    }
    refresh.mutate(undefined, { onSuccess: () => hardNavigate("/parceiro") });
  };
  return (
    <Button size="lg" onClick={goToPartnerArea} loading={refresh.isPending} loadingText="Abrindo…">
      Ir para a área do parceiro
      <ArrowRight aria-hidden="true" />
    </Button>
  );
}

function StatusView({ partner, onReapply }: { partner: PartnerProfile; onReapply: () => void }) {
  const meta = partnerStatusMeta[partner.status];
  if (partner.status === "approved") {
    return (
      <PanelShell title="Parceria aprovada!" description="Seu cadastro foi aprovado. Já dá para publicar anúncios e receber reservas.">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Stamp className="w-24 shrink-0 sm:w-28" label="Aprovado" />
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={meta.tone}>{meta.label}</Badge>
              {partner.reviewedAt ? <span className="text-[0.95rem] text-ink-muted">em {formatDateTime(partner.reviewedAt)}</span> : null}
            </div>
            <ApplicationSummary partner={partner} />
            <div>
              <ApprovedActions />
            </div>
          </div>
        </div>
      </PanelShell>
    );
  }
  if (partner.status === "pending") {
    return (
      <PanelShell title="Recebemos sua solicitação" description="A equipe Viajar+ analisa cada parceria com cuidado. Você recebe uma notificação e um e-mail assim que houver resposta.">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Postmark className="shrink-0 self-center sm:self-start">
            <Hourglass aria-hidden="true" className="size-8 text-terracotta-800" />
          </Postmark>
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2" role="status">
              <Badge tone={meta.tone}>{meta.label}</Badge>
            </div>
            <ApplicationSummary partner={partner} />
            <Link href="/conta/notificacoes" className={cn(buttonVariants({ variant: "paper", size: "sm" }), "self-start")}>
              Ver minhas notificações
            </Link>
          </div>
        </div>
      </PanelShell>
    );
  }
  if (partner.status === "rejected") {
    return (
      <PanelShell title="Sua solicitação não foi aprovada" description="Leia o retorno da equipe, ajuste o que for preciso e envie de novo.">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {partner.reviewedAt ? <span className="text-[0.95rem] text-ink-muted">em {formatDateTime(partner.reviewedAt)}</span> : null}
          </div>
          {partner.rejectionReason ? (
            <blockquote className="rounded-field border-l-4 border-terracotta-600 bg-terracotta-100/50 px-4 py-3 text-[1.02rem] text-ink">
              <p className="mb-1 text-[0.9rem] font-semibold text-terracotta-800">Motivo informado</p>
              {partner.rejectionReason}
            </blockquote>
          ) : null}
          <ApplicationSummary partner={partner} />
          <Button variant="secondary" onClick={onReapply} className="self-start">
            <RotateCcw aria-hidden="true" />
            Enviar nova solicitação
          </Button>
        </div>
      </PanelShell>
    );
  }
  return (
    <PanelShell title="Parceria suspensa" description="Sua parceria está suspensa. Fale com a equipe Viajar+ para entender os próximos passos.">
      <div className="flex flex-col gap-4">
        <Badge tone={meta.tone} className="self-start">
          {meta.label}
        </Badge>
        <ApplicationSummary partner={partner} />
      </div>
    </PanelShell>
  );
}

function AuthenticatedPanel() {
  const query = useMyPartnerQuery();
  const [reapplying, setReapplying] = useState(false);
  if (query.isPending) return <PanelSkeleton />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  const partner = query.data;
  if (!partner || (partner.status === "rejected" && reapplying)) {
    return (
      <PanelShell
        title={partner ? "Nova solicitação" : "Solicite sua parceria"}
        description={partner ? "Revise os dados abaixo. Mantivemos o que você enviou da última vez." : "Leva poucos minutos. Depois da aprovação, você cadastra seus anúncios na área do parceiro."}
      >
        <PartnerApplicationForm
          previous={partner}
          onSubmitted={() => setReapplying(false)}
          onCancel={partner ? () => setReapplying(false) : undefined}
        />
      </PanelShell>
    );
  }
  return <StatusView partner={partner} onReapply={() => setReapplying(true)} />;
}

export function PartnerApplicationPanel() {
  const status = useSessionStore((state) => state.status);
  if (status === "idle" || status === "loading") return <PanelSkeleton />;
  if (status === "anonymous") {
    return (
      <PanelShell title="Entre para solicitar" description="A solicitação fica ligada à sua conta Viajar+. Assim você acompanha a análise e recebe a resposta por notificação e e-mail.">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={LOGIN_HREF} className={buttonVariants({ variant: "primary", size: "lg" })}>
            Entrar e solicitar
          </Link>
          <Link href={SIGNUP_HREF} className={buttonVariants({ variant: "paper", size: "lg" })}>
            Criar conta grátis
          </Link>
        </div>
      </PanelShell>
    );
  }
  return <AuthenticatedPanel />;
}
