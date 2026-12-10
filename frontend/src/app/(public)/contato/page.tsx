import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Fale com a equipe", description: "Como falar com a equipe Viajar+." };

const CONTACT_EMAIL = "contato@viajar.local";

export default function ContactPage() {
  return (
    <LegalPage
      title="Fale com a equipe"
      intro="Precisa trocar o e-mail da conta, mudar o documento da parceria ou entender uma suspensão? Escreva para a equipe Viajar+."
      sections={[
        {
          title: "E-mail",
          body: (
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-2 font-semibold text-forest-900 underline underline-offset-2"
            >
              <Mail aria-hidden="true" className="size-4" />
              {CONTACT_EMAIL}
            </a>
          ),
        },
        {
          title: "O que informar",
          body: "Conte o e-mail da sua conta e, se for sobre uma reserva, o código que começa com VJ-. Para parceiros, diga o nome comercial cadastrado.",
        },
        {
          title: "Avaliação ofensiva?",
          body: "Use o botão Denunciar na própria avaliação. A denúncia chega direto para a moderação.",
        },
      ]}
    />
  );
}
