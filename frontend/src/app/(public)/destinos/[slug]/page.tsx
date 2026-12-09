import type { DestinationDetail } from "@viajar/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationDetailView } from "@/components/destinations/destination-detail-view";
import { serverGet } from "@/lib/server-api";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function loadDestination(slug: string) {
  return serverGet<DestinationDetail>(`/destinations/${encodeURIComponent(slug)}`);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await loadDestination(slug);
  if (!data) return { title: "Destino" };
  const description = data.summary ?? `Hospedagens, experiências e pontos de interesse em ${data.name}, ${data.region.name}, Paraná.`;
  return {
    title: `${data.name}, ${data.region.name}`,
    description,
    alternates: { canonical: `/destinos/${data.slug}` },
    openGraph: {
      title: `${data.name} | Viajar+`,
      description,
      type: "article",
      images: data.coverImage ? [{ url: data.coverImage, alt: data.name }] : undefined,
    },
  };
}

export default async function DestinationPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadDestination(slug);
  if (result.notFound) notFound();
  return <DestinationDetailView slug={slug} initialData={result.data} />;
}
