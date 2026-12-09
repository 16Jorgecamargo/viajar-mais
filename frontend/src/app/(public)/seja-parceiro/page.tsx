import type { Metadata } from "next";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { buttonVariants } from "@/components/ui/button";
import { PartnerSteps, PartnerTools } from "@/features/partners/components/become-partner-content";
import { PartnerApplicationPanel } from "@/features/partners/components/partner-application-panel";

export const metadata: Metadata = {
  title: "Seja parceiro",
  description: "Cadastre sua hospedagem ou experiência turística no Paraná e receba reservas pela Viajar+.",
  alternates: { canonical: "/seja-parceiro" },
};

export default function BecomePartnerPage() {
  return (
    <>
      <IllustratedHeader
        variant="public"
        scene="mata"
        title="Receba viajantes do Paraná inteiro"
        description="Pousadas, chalés, hotéis, guias e passeios: a Viajar+ leva sua hospedagem ou experiência para quem já está planejando a próxima viagem."
        actions={
          <a href="#solicitar" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Quero ser parceiro
          </a>
        }
      />
      <div className="pt-4">
        <PartnerSteps />
        <PartnerTools />
        <section id="solicitar" aria-label="Solicitação de parceria" className="mx-auto max-w-3xl scroll-mt-28 px-5 pt-14 sm:px-8">
          <PartnerApplicationPanel />
        </section>
      </div>
    </>
  );
}
