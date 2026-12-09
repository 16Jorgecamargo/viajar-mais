import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { AdminPartnersScreen } from "@/features/partners/components/admin-partners-screen";

export const metadata: Metadata = { title: "Parceiros" };

export default function AdminPartnersPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="admin"
        title="Solicitações de parceria"
        description="Analise quem quer anunciar hospedagens e experiências. Toda aprovação ou recusa fica registrada na auditoria."
      />
      <Suspense fallback={<GralhaLoader label="Carregando solicitações…" />}>
        <AdminPartnersScreen />
      </Suspense>
    </div>
  );
}
