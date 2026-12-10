import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Política de privacidade", description: "Como a Viajar+ trata os seus dados pessoais (LGPD)." };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Política de privacidade"
      intro="Seguimos a LGPD: guardamos só o necessário para as reservas funcionarem e você controla os seus dados."
      sections={[
        {
          title: "O que guardamos",
          body: "Nome, e-mail, telefone, interesses de viagem, reservas, avaliações e o histórico de pagamentos simulados. Do cartão guardamos apenas os quatro últimos dígitos informados.",
        },
        {
          title: "Para que usamos",
          body: "Para confirmar reservas, emitir comprovantes, recomendar hospedagens e experiências pelo seu perfil e enviar avisos sobre as suas viagens. Novidades por e-mail só chegam se você marcar essa opção.",
        },
        {
          title: "Com quem compartilhamos",
          body: "O parceiro da reserva vê o seu nome e os dados da estadia ou da experiência. Nada é vendido nem repassado a terceiros.",
        },
        {
          title: "Seus direitos",
          body: (
            <>
              Em <Link href="/conta/configuracoes" className="font-semibold text-forest-900 underline underline-offset-2">Configurações</Link> você baixa uma cópia dos seus dados e exclui a conta. A exclusão anonimiza nome, e-mail e telefone e encerra todas as sessões.
            </>
          ),
        },
        {
          title: "Segurança",
          body: "Senhas são guardadas com bcrypt, a sessão fica em cookies httpOnly e cada acesso confere o seu papel na plataforma.",
        },
      ]}
    />
  );
}
