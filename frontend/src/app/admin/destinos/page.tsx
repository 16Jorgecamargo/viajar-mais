import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { DestinationsScreen } from "@/features/admin-catalog/components/destinations-screen";

export const metadata: Metadata = { title: "Destinos" };

export default function AdminDestinationsPage() {
  return (
    <AdminPage
      title="Destinos e regiões"
      description="Cadastre os lugares do mapa do Paraná, publique, destaque na página inicial e ajuste o texto das regiões turísticas."
      loadingLabel="Carregando destinos…"
    >
      <DestinationsScreen />
    </AdminPage>
  );
}
