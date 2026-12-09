import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { SearchPageFallback } from "@/components/catalog/search-page-fallback";
import { SearchScreen } from "@/components/catalog/search-screen";

export const metadata: Metadata = {
  title: "Hospedagens no Paraná",
  description: "Chalés, pousadas, hotéis, resorts e casas de temporada no Paraná, com preço do período e disponibilidade.",
  alternates: { canonical: "/hospedagens" },
  openGraph: {
    title: "Hospedagens no Paraná | Viajar+",
    description: "Chalés, pousadas, hotéis e resorts com preço do período e disponibilidade.",
    images: ["/assets/images/journey/stay-araucaria-chalet.webp"],
  },
};

export default function AccommodationsPage() {
  return (
    <>
      <IllustratedHeader
        scene="mata"
        title="Um lugar para descansar"
        description="Informe as datas e quantas pessoas vão. Mostramos só o que tem vaga, já com o valor total da estadia."
      />
      <Suspense fallback={<SearchPageFallback />}>
        <SearchScreen mode="accommodation" />
      </Suspense>
    </>
  );
}
