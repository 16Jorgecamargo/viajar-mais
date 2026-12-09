import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminListingsScreen } from "@/features/admin-listings/components/admin-listings-screen";

export const metadata: Metadata = { title: "Anúncios" };

export default function AdminListingsPage() {
  return (
    <AdminPage
      title="Moderação de anúncios"
      description="Revise hospedagens e experiências antes de irem ao ar. Aprovações, recusas e suspensões ficam registradas na auditoria."
      loadingLabel="Carregando anúncios…"
    >
      <AdminListingsScreen />
    </AdminPage>
  );
}
