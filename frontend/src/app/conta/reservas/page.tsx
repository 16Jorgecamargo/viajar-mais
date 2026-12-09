import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { ReservationList } from "@/components/reservations/reservation-list";

export const metadata: Metadata = { title: "Reservas" };

export default function ReservationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Minhas reservas"
        description="Pague o que está pendente, acompanhe as próximas viagens e guarde os comprovantes das que já aconteceram."
      />
      <Suspense fallback={<GralhaLoader label="Carregando reservas…" />}>
        <ReservationList />
      </Suspense>
    </div>
  );
}
