import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { CreateItineraryDialog } from "@/components/itineraries/create-itinerary-dialog";
import { ItineraryList, ItineraryListSkeleton } from "@/components/itineraries/itinerary-list";

export const metadata: Metadata = { title: "Meus roteiros" };

export default function ItinerariesPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Meus roteiros"
        description="Organize a viagem dia a dia, junte reservas e favoritos e compartilhe com quem vai junto."
        actions={<CreateItineraryDialog />}
      />
      <Suspense fallback={<ItineraryListSkeleton />}>
        <ItineraryList />
      </Suspense>
    </div>
  );
}
