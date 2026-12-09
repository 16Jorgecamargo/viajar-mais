import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminReviewReportsScreen } from "@/features/admin-reviews/components/admin-review-reports-screen";

export const metadata: Metadata = { title: "Avaliações" };

export default function AdminReviewsPage() {
  return (
    <AdminPage
      title="Denúncias de avaliações"
      description="Decida se uma avaliação denunciada continua no ar. Cada decisão avisa os envolvidos e fica registrada na auditoria."
      loadingLabel="Carregando denúncias…"
    >
      <AdminReviewReportsScreen />
    </AdminPage>
  );
}
