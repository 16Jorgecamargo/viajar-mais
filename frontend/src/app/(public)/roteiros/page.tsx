import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { JournalList } from "@/features/itineraries-public/components/journal-list";

export const metadata: Metadata = {
  title: "Roteiros de viajantes",
  description: "Diários de viagem pelo Paraná compartilhados por outros viajantes, dia a dia, com hospedagens, passeios e anotações.",
  alternates: { canonical: "/roteiros" },
  openGraph: {
    title: "Roteiros de viajantes | Viajar+",
    description: "Diários de viagem pelo Paraná, dia a dia.",
    images: ["/assets/images/journey/train.webp"],
  },
};

export default function PublicItinerariesPage() {
  return (
    <>
      <IllustratedHeader
        scene="mata"
        title="Diários de quem já foi"
        description="Roteiros que outros viajantes deixaram públicos, dia a dia: onde dormiram, o que fizeram e o que anotaram no caminho."
      />
      <Suspense fallback={<GralhaLoader className="py-24" label="Folheando os diários…" />}>
        <JournalList />
      </Suspense>
    </>
  );
}
