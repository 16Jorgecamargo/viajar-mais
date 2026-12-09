import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminUsersScreen } from "@/features/admin-users/components/admin-users-screen";

export const metadata: Metadata = { title: "Usuários" };

export default function AdminUsersPage() {
  return (
    <AdminPage title="Usuários" description="Busque contas, ajuste papéis e suspenda ou reative acessos. Cada mudança fica registrada na auditoria." loadingLabel="Carregando usuários…">
      <AdminUsersScreen />
    </AdminPage>
  );
}
