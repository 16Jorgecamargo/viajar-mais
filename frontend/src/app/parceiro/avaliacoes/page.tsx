import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { ReviewsScreen } from "@/features/partner-dashboard/components/reviews-screen";

export const metadata: Metadata = { title: "Avaliações" };

export default function PartnerReviewsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        title="Avaliações"
        description="O que os viajantes contaram sobre seus anúncios. Responder com cuidado mostra que você está presente."
      />
      <Suspense fallback={<GralhaLoader label="Carregando avaliações…" />}>
        <ReviewsScreen />
      </Suspense>
    </div>
  );
}
