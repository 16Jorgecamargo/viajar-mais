import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { SearchPageFallback } from "@/components/catalog/search-page-fallback";
import { SearchScreen } from "@/components/catalog/search-screen";

export const metadata: Metadata = {
  title: "Experiências no Paraná",
  description: "Passeios, aventura, gastronomia e natureza com guias locais no Paraná. Veja as datas com vagas e reserve.",
  alternates: { canonical: "/experiencias" },
  openGraph: {
    title: "Experiências no Paraná | Viajar+",
    description: "Passeios, aventura, gastronomia e natureza com guias locais.",
    images: ["/assets/images/journey/experience-rafting.webp"],
  },
};

export default function ExperiencesPage() {
  return (
    <>
      <IllustratedHeader
        scene="falls"
        title="Algo para lembrar depois"
        description="Do trem da Serra do Mar ao rafting no Iguaçu. Escolha o dia e veja quantas vagas restam em cada saída."
      />
      <Suspense fallback={<SearchPageFallback />}>
        <SearchScreen mode="experience" />
      </Suspense>
    </>
  );
}
