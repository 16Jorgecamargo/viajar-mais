import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { ReportsScreen } from "@/features/partner-dashboard/components/reports-screen";

export const metadata: Metadata = { title: "Relatórios" };

export default function PartnerReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        title="Relatórios"
        description="Reservas e faturamento simulado por período. Baixe em CSV para abrir na planilha."
      />
      <Suspense fallback={<GralhaLoader label="Montando o relatório…" />}>
        <ReportsScreen />
      </Suspense>
    </div>
  );
}
