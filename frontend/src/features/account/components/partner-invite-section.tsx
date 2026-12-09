"use client";

import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { buttonVariants } from "@/components/ui/button";
import { isPartner } from "@/lib/roles";
import { useSessionStore } from "@/stores/session";
import { OverviewSection } from "./overview-layout";

const statusCopy = {
  pending: { title: "Sua parceria está em análise", text: "A equipe Viajar+ está conferindo os dados. Você recebe um aviso assim que houver resposta.", cta: "Acompanhar solicitação" },
  rejected: { title: "Sua solicitação precisa de ajustes", text: "Veja o motivo informado pela equipe e envie uma nova solicitação quando quiser.", cta: "Ver motivo" },
  suspended: { title: "Parceria suspensa", text: "Sua parceria está suspensa no momento. Veja os detalhes da solicitação.", cta: "Ver detalhes" },
} as const;

export function PartnerInviteSection() {
  const user = useSessionStore((state) => state.user);
  if (!user || isPartner(user.roles) || user.partner?.status === "approved") return null;
  const status = user.partner?.status;
  const copy =
    status
      ? statusCopy[status]
      : { title: "Recebe viajantes no Paraná?", text: "Cadastre sua pousada, chalé ou passeio e alcance quem já está planejando a viagem.", cta: "Quero ser parceiro" };
  return (
    <OverviewSection id="partner-invite" title={copy.title} span="full" className="relative overflow-hidden md:pr-56">
      <div className="flex flex-col items-start gap-4">
        <p className="max-w-[60ch] text-[1rem] text-ink-soft">{copy.text}</p>
        <Link href="/seja-parceiro" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          {copy.cta}
        </Link>
      </div>
      <img src={artAssets.landmarkChalet} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-3 right-6 hidden w-44 drop-shadow-[0_6px_8px_rgb(48_30_8/0.25)] md:block" />
    </OverviewSection>
  );
}
