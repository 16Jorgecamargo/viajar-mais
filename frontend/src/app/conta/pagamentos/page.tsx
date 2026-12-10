import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { PaymentHistory } from "@/components/payments/payment-history";
import { SavedCardsSection } from "@/features/saved-cards/components/saved-cards-section";

export const metadata: Metadata = { title: "Pagamentos" };

export default function PaymentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Pagamentos"
        description="Cartões salvos, cobranças, tentativas recusadas e estornos das suas reservas. Todos os pagamentos são simulados para demonstração."
      />
      <SavedCardsSection />
      <Suspense fallback={<GralhaLoader label="Carregando pagamentos…" />}>
        <PaymentHistory />
      </Suspense>
    </div>
  );
}
