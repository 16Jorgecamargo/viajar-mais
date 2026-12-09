import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { DestinationsExplorer } from "@/components/destinations/destinations-explorer";
import { GralhaLoader } from "@/components/ui/gralha-loader";

export const metadata: Metadata = {
  title: "Destinos no Paraná",
  description: "Explore as 11 regiões turísticas do Paraná no mapa ilustrado e descubra cidades, parques e roteiros de cada uma.",
  alternates: { canonical: "/destinos" },
  openGraph: {
    title: "Destinos no Paraná | Viajar+",
    description: "As 11 regiões turísticas do Paraná num mapa de papel recortado.",
    images: ["/assets/images/journey/state-map.webp"],
  },
};

export default function DestinationsPage() {
  return (
    <>
      <IllustratedHeader
        scene="falls"
        title="O Paraná, região por região"
        description="Passe o mouse ou use o teclado no mapa para conhecer cada canto do estado. Escolha uma região para ver os destinos dela."
      />
      <Suspense fallback={<GralhaLoader className="py-24" label="Abrindo o mapa…" />}>
        <DestinationsExplorer />
      </Suspense>
    </>
  );
}
