import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { LoyaltyDashboard } from "@/components/loyalty/loyalty-dashboard";
import { GralhaLoader } from "@/components/ui/gralha-loader";

export const metadata: Metadata = { title: "Fidelidade" };

export default function LoyaltyPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Viajar+ Fidelidade"
        description="Da semente à araucária: cada viagem concluída rende pontos que viram descontos nas próximas."
      />
      <Suspense fallback={<GralhaLoader label="Carregando seus pontos…" />}>
        <LoyaltyDashboard />
      </Suspense>
    </div>
  );
}
