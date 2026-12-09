import type { AccommodationDetail } from "@viajar/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccommodationDetailView } from "@/components/lodging/accommodation-detail-view";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import type { StayParams } from "@/features/lodging/keys";
import { readStayParams, recordReader } from "@/features/lodging/stay";
import { serverGet } from "@/lib/server-api";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function loadAccommodation(slug: string, stay: StayParams) {
  return serverGet<AccommodationDetail>(`/accommodations/${encodeURIComponent(slug)}`, {
    query: { checkIn: stay.checkIn, checkOut: stay.checkOut, guests: stay.guests },
    revalidate: 30,
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await loadAccommodation(slug, {});
  if (!data) return { title: "Hospedagem" };
  const description = `${data.summary} ${data.category.name} em ${data.destination.name}, ${data.region.name}.`;
  const cover = [...data.photos].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  return {
    title: `${data.name} em ${data.destination.name}`,
    description,
    alternates: { canonical: `/hospedagens/${data.slug}` },
    openGraph: {
      title: `${data.name} | Viajar+`,
      description,
      images: cover ? [{ url: cover.url, alt: cover.alt }] : undefined,
    },
  };
}

export default async function AccommodationPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const stay = readStayParams(recordReader(await searchParams));
  const result = await loadAccommodation(slug, stay);
  if (result.notFound) notFound();
  return (
    <Suspense fallback={<GralhaLoader className="py-32" label="Abrindo a hospedagem…" />}>
      <AccommodationDetailView slug={slug} initialData={result.data} initialStay={stay} />
    </Suspense>
  );
}
