import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminAuditScreen } from "@/features/admin-audit/components/admin-audit-screen";

export const metadata: Metadata = { title: "Auditoria" };

export default function AdminAuditPage() {
  return (
    <AdminPage title="Auditoria" description="Quem fez o quê e quando. Toda ação administrativa fica registrada com os dados enviados." loadingLabel="Carregando registros…">
      <AdminAuditScreen />
    </AdminPage>
  );
}
