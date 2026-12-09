import type { Metadata } from "next";
import { ItineraryEditor } from "@/components/itineraries/itinerary-editor";

export const metadata: Metadata = { title: "Editar roteiro" };

export default async function ItineraryEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ItineraryEditor id={id} />;
}
