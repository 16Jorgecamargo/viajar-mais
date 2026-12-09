import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { CategoriesScreen } from "@/features/admin-catalog/components/categories-screen";

export const metadata: Metadata = { title: "Categorias" };

export default function AdminCategoriesPage() {
  return (
    <AdminPage
      title="Categorias e comodidades"
      description="Os cadastros de referência que organizam destinos, hospedagens e experiências em todo o site."
      loadingLabel="Carregando categorias…"
    >
      <CategoriesScreen />
    </AdminPage>
  );
}
