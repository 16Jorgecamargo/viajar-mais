import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { PaymentHistory } from "@/components/payments/payment-history";

export const metadata: Metadata = { title: "Pagamentos" };

export default function PaymentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Pagamentos"
        description="Cobranças, tentativas recusadas e estornos das suas reservas. Todos os pagamentos são simulados para demonstração."
      />
      <Suspense fallback={<GralhaLoader label="Carregando pagamentos…" />}>
        <PaymentHistory />
      </Suspense>
    </div>
  );
}
