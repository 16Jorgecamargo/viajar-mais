import type { ExperienceDetail } from "@viajar/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExperienceDetailView } from "@/components/experiences/experience-detail-view";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { serverGet } from "@/lib/server-api";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function loadExperience(slug: string) {
  return serverGet<ExperienceDetail>(`/experiences/${encodeURIComponent(slug)}`, { revalidate: 30 });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await loadExperience(slug);
  if (!data) return { title: "Experiência" };
  const description = `${data.summary} ${data.category.name} em ${data.destination.name}, ${data.region.name}.`;
  const cover = [...data.photos].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  return {
    title: `${data.name} em ${data.destination.name}`,
    description,
    alternates: { canonical: `/experiencias/${data.slug}` },
    openGraph: {
      title: `${data.name} | Viajar+`,
      description,
      images: cover ? [{ url: cover.url, alt: cover.alt }] : undefined,
    },
  };
}

export default async function ExperiencePage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadExperience(slug);
  if (result.notFound) notFound();
  return (
    <Suspense fallback={<GralhaLoader className="py-32" label="Abrindo a experiência…" />}>
      <ExperienceDetailView slug={slug} initialData={result.data} />
    </Suspense>
  );
}
