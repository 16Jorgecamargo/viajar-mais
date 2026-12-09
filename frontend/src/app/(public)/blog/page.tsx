import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { BlogList } from "@/components/blog/blog-list";
import { GralhaLoader } from "@/components/ui/gralha-loader";

export const metadata: Metadata = {
  title: "Blog",
  description: "Histórias, comidas típicas, festas e dicas de viagem pelo Paraná, escritas por quem conhece o caminho.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog | Viajar+",
    description: "Histórias e dicas de viagem pelo Paraná.",
    images: ["/assets/images/journey/story-jay.webp"],
  },
};

export default function BlogPage() {
  return (
    <>
      <IllustratedHeader
        scene="mata"
        title="Histórias do caminho"
        description="Barreado, pinhão, trem na serra e cidades que guardam o tempo. Leia antes de ir e chegue sabendo o que procurar."
      />
      <Suspense fallback={<GralhaLoader className="py-24" label="Buscando os artigos…" />}>
        <BlogList />
      </Suspense>
    </>
  );
}
