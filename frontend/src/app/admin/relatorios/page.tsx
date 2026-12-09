import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminReportsScreen } from "@/features/admin-reports/components/admin-reports-screen";

export const metadata: Metadata = { title: "Relatórios" };

export default function AdminReportsPage() {
  return (
    <AdminPage title="Relatórios" description="Reservas e movimentação financeira simulada por período, com exportação em CSV." loadingLabel="Carregando relatórios…">
      <AdminReportsScreen />
    </AdminPage>
  );
}
