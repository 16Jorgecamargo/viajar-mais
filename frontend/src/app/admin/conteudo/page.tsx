import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { ContentScreen } from "@/features/admin-content/components/content-screen";

export const metadata: Metadata = { title: "Conteúdo" };

export default function AdminContentPage() {
  return (
    <AdminPage
      title="Conteúdo e campanhas"
      description="Artigos do blog, promoções de temporada, cupons de desconto e benefícios do programa de fidelidade."
      loadingLabel="Carregando conteúdo…"
    >
      <ContentScreen />
    </AdminPage>
  );
}
