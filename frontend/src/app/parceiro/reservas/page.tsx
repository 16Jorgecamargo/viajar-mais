import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { ReservationsScreen } from "@/features/partner-reservations/components/reservations-screen";

export const metadata: Metadata = { title: "Reservas" };

export default function PartnerReservationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        title="Reservas recebidas"
        description="Acompanhe quem vem, conclua estadias e passeios realizados e cancele quando for preciso."
      />
      <Suspense fallback={<GralhaLoader label="Carregando reservas…" />}>
        <ReservationsScreen />
      </Suspense>
    </div>
  );
}
