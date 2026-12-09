"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { StateIllustration } from "@/components/ui/state-illustration";
import { useRefreshSessionMutation } from "@/features/auth/hooks";
import { useMyPartnerQuery } from "@/features/partners/hooks";
import { partnerStatusMeta } from "@/features/partners/partner-format";
import { hardNavigate } from "@/lib/navigation";
import { usePartnerAccess } from "./use-partner-access";

function StatusCard({ children }: { children: ReactNode }) {
  return (
    <div className="paper-light mx-auto flex max-w-2xl flex-col items-center gap-5 rounded-sheet border border-cream-500/80 px-6 py-10 text-center shadow-[var(--shadow-paper)] sm:px-10">
      {children}
    </div>
  );
}

function RefreshAccessButton() {
  const pathname = usePathname();
  const refresh = useRefreshSessionMutation();
  return (
    <Button
      variant="paper"
      loading={refresh.isPending}
      loadingText="Atualizando…"
      onClick={() => refresh.mutate(undefined, { onError: () => hardNavigate(`/entrar?next=${encodeURIComponent(pathname)}`) })}
    >
      Atualizar acesso
    </Button>
  );
}

function NotPartnerYet() {
  const query = useMyPartnerQuery();
  const partner = query.data;
  if (query.isPending) return <GralhaLoader label="Conferindo sua parceria…" />;
  if (!partner) {
    return (
      <StatusCard>
        <StateIllustration art="compass" />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[clamp(1.9rem,4vw,2.6rem)] text-forest-900">Esta área é para parceiros</h1>
          <p className="text-[1.05rem] text-ink-soft">
            Para cadastrar hospedagens ou experiências, envie uma solicitação de parceria. A equipe Viajar+ analisa os dados e libera o acesso.
          </p>
        </div>
        <Link href="/seja-parceiro" className={buttonVariants({ variant: "primary" })}>
          Quero ser parceiro
        </Link>
      </StatusCard>
    );
  }
  const meta = partnerStatusMeta[partner.status];
  const copy = {
    pending: {
      title: "Sua solicitação está em análise",
      body: "Assim que a equipe aprovar, esta área abre para você cadastrar anúncios. Você recebe um aviso por notificação e e-mail.",
      cta: "Acompanhar solicitação",
    },
    rejected: {
      title: "Sua solicitação não foi aprovada",
      body: "Confira o motivo abaixo, ajuste os dados e envie uma nova solicitação quando quiser.",
      cta: "Revisar solicitação",
    },
    suspended: {
      title: "Sua parceria está suspensa",
      body: "Enquanto a suspensão durar, os anúncios ficam fora do ar e esta área fica bloqueada. Fale com a equipe Viajar+ para entender os próximos passos.",
      cta: "Ver detalhes da parceria",
    },
    approved: {
      title: "Sua parceria foi aprovada",
      body: "Atualize o acesso da sua conta para abrir a área do parceiro.",
      cta: "Ver detalhes da parceria",
    },
  }[partner.status];
  return (
    <StatusCard>
      <StateIllustration art={partner.status === "pending" ? "araucaria" : "capybara"} />
      <Badge tone={meta.tone}>Parceria {meta.label.toLowerCase()}</Badge>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[clamp(1.9rem,4vw,2.6rem)] text-forest-900">{copy.title}</h1>
        <p className="text-[1.05rem] text-ink-soft">{copy.body}</p>
      </div>
      {partner.rejectionReason ? (
        <div className="w-full rounded-field border-l-4 border-danger-600 bg-danger-100 px-4 py-3 text-left">
          <p className="text-[0.9rem] font-semibold text-danger-700">Motivo informado</p>
          <p className="text-ink">{partner.rejectionReason}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/seja-parceiro" className={buttonVariants({ variant: "primary" })}>
          {copy.cta}
        </Link>
        {partner.status === "approved" ? <RefreshAccessButton /> : null}
      </div>
    </StatusCard>
  );
}

export function PartnerAccessGate({ children }: { children: ReactNode }) {
  const { status, isPartner } = usePartnerAccess();
  const pathname = usePathname();
  if (status === "idle" || status === "loading") return <GralhaLoader label="Abrindo a área do parceiro…" />;
  if (status === "anonymous") {
    return (
      <EmptyState
        art="capybara"
        title="Sua sessão terminou"
        description="Por segurança, entre de novo para continuar de onde parou."
        action={
          <Link href={`/entrar?next=${encodeURIComponent(pathname)}`} className={buttonVariants({ variant: "primary" })}>
            Entrar novamente
          </Link>
        }
      />
    );
  }
  if (!isPartner) return <NotPartnerYet />;
  return <>{children}</>;
}
