import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Termos de uso", description: "Regras de uso da plataforma Viajar+." };

export default function TermsPage() {
  return (
    <LegalPage
      title="Termos de uso"
      intro="A Viajar+ é um projeto acadêmico que reúne hospedagens e experiências do Paraná. Ao criar uma conta você concorda com as regras abaixo."
      sections={[
        {
          title: "Conta",
          body: "Cada pessoa mantém uma conta própria, com e-mail e senha pessoais. Você é responsável pelas reservas feitas com o seu acesso e pode excluir a conta a qualquer momento em Configurações.",
        },
        {
          title: "Reservas e pagamentos",
          body: "Os preços são calculados pela plataforma no momento da reserva e ficam congelados depois do pagamento. Os pagamentos são simulados: nenhum valor real é cobrado e nenhum número de cartão é armazenado.",
        },
        {
          title: "Cancelamentos e alterações",
          body: "Cada anúncio segue uma política de cancelamento (flexível, moderada ou rígida) que aparece antes da confirmação. A mesma política vale para a diferença devolvida quando você reduz uma reserva.",
        },
        {
          title: "Avaliações",
          body: "Só quem concluiu a reserva pode avaliar, e parceiros não podem reservar nem avaliar os próprios anúncios. Avaliações ofensivas podem ser denunciadas e são analisadas pela administração.",
        },
        {
          title: "Parceiros",
          body: "Hospedagens e experiências passam por análise antes de aparecer na busca. A administração pode suspender anúncios que descumpram estas regras.",
        },
        {
          title: "Dúvidas",
          body: (
            <>
              Escreva para a equipe pela página de <Link href="/contato" className="font-semibold text-forest-900 underline underline-offset-2">contato</Link>.
            </>
          ),
        },
      ]}
    />
  );
}
