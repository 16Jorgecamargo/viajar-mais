import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminTransactionsScreen } from "@/features/admin-transactions/components/admin-transactions-screen";

export const metadata: Metadata = { title: "Transações" };

export default function AdminTransactionsPage() {
  return (
    <AdminPage title="Transações simuladas" description="Cobranças e estornos de demonstração. Nenhum valor real é movimentado." loadingLabel="Carregando transações…">
      <AdminTransactionsScreen />
    </AdminPage>
  );
}
