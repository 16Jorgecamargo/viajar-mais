import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminDashboardScreen } from "@/features/admin-dashboard/components/admin-dashboard-screen";

export const metadata: Metadata = { title: "Painel" };

export default function AdminDashboardPage() {
  return (
    <AdminPage title="Painel da plataforma" description="Usuários, parceiros, anúncios, reservas e receita simulada em um só lugar." loadingLabel="Carregando indicadores…">
      <AdminDashboardScreen />
    </AdminPage>
  );
}
