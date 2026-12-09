import type { Metadata } from "next";
import { ReservationDetailView } from "@/components/reservations/reservation-detail-view";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  return { title: `Reserva ${decodeURIComponent(code).toUpperCase()}` };
}

export default async function ReservationDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ReservationDetailView code={decodeURIComponent(code).toUpperCase()} />;
}
