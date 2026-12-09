import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { MyReviews } from "@/components/reviews/my-reviews";
import { GralhaLoader } from "@/components/ui/gralha-loader";

export const metadata: Metadata = { title: "Avaliações" };

export default function ReviewsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Avaliações"
        description="Conte como foram suas estadias e passeios. Cada avaliação ajuda outros viajantes a escolher."
      />
      <Suspense fallback={<GralhaLoader label="Carregando avaliações…" />}>
        <MyReviews />
      </Suspense>
    </div>
  );
}
