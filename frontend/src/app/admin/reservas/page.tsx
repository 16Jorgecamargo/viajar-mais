import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminReservationsScreen } from "@/features/admin-reservations/components/admin-reservations-screen";

export const metadata: Metadata = { title: "Reservas" };

export default function AdminReservationsPage() {
  return (
    <AdminPage title="Reservas" description="Consulte todas as reservas de hospedagens e experiências por código, situação e período." loadingLabel="Carregando reservas…">
      <AdminReservationsScreen />
    </AdminPage>
  );
}
