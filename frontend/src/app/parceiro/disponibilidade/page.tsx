import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { RoleGate } from "@/components/partner/role-gate";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { AvailabilityScreen } from "@/features/partner-listings/components/availability-screen";

export const metadata: Metadata = { title: "Disponibilidade" };

export default function AvailabilityPage() {
  return (
    <RoleGate role="lodging">
      <div className="flex flex-col gap-6">
        <IllustratedHeader
          variant="partner"
          title="Disponibilidade"
          description="Veja as reservas de cada dia, defina diárias especiais e feche datas por tipo de acomodação."
        />
        <Suspense fallback={<GralhaLoader label="Abrindo o calendário…" />}>
          <AvailabilityScreen />
        </Suspense>
      </div>
    </RoleGate>
  );
}
