import type { PublicItinerary } from "@viajar/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JournalView } from "@/features/itineraries-public/components/journal-view";
import { serverGet } from "@/lib/server-api";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function loadItinerary(slug: string) {
  return serverGet<PublicItinerary>(`/itineraries/public/${encodeURIComponent(slug)}`, { revalidate: 60 });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await loadItinerary(slug);
  if (!data) return { title: "Roteiro" };
  const place = data.destination ? ` em ${data.destination.name}` : " pelo Paraná";
  const description = `Diário de viagem de ${data.authorFirstName}${place}: ${data.days.length} ${data.days.length === 1 ? "dia" : "dias"} com hospedagens, passeios e anotações.`;
  return {
    title: data.title,
    description,
    alternates: { canonical: `/roteiros/${data.slug}` },
    openGraph: { title: `${data.title} | Viajar+`, description, type: "article", images: ["/assets/images/journey/train.webp"] },
  };
}

export default async function PublicItineraryPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadItinerary(slug);
  if (result.notFound) notFound();
  return <JournalView slug={slug} initialData={result.data} />;
}
