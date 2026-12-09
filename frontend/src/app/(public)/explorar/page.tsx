import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { SearchPageFallback } from "@/components/catalog/search-page-fallback";
import { SearchScreen } from "@/components/catalog/search-screen";

export const metadata: Metadata = {
  title: "Explorar o Paraná",
  description: "Busque hospedagens e experiências por região, destino, datas, preço e avaliação em todo o Paraná.",
  alternates: { canonical: "/explorar" },
  openGraph: {
    title: "Explorar o Paraná | Viajar+",
    description: "Hospedagens e experiências do litoral ao oeste, filtradas do seu jeito.",
    images: ["/assets/images/journey/state-map.webp"],
  },
};

export default function ExplorePage() {
  return (
    <>
      <IllustratedHeader
        scene="mata"
        title="Para onde a viagem vai?"
        description="Chalés entre araucárias, rafting no Iguaçu, mesa farta em Curitiba. Escolha uma região no mapa, as datas e quem vai junto."
      />
      <Suspense fallback={<SearchPageFallback />}>
        <SearchScreen mode="all" />
      </Suspense>
    </>
  );
}
