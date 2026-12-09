import type { Article } from "@viajar/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/blog/article-view";
import { serverGet } from "@/lib/server-api";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function loadArticle(slug: string) {
  return serverGet<Article>(`/articles/${encodeURIComponent(slug)}`, { revalidate: 300 });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await loadArticle(slug);
  if (!data) return { title: "Artigo" };
  return {
    title: data.title,
    description: data.excerpt,
    alternates: { canonical: `/blog/${data.slug}` },
    authors: [{ name: data.authorName }],
    openGraph: {
      title: `${data.title} | Viajar+`,
      description: data.excerpt,
      type: "article",
      publishedTime: data.publishedAt ?? undefined,
      authors: [data.authorName],
      images: data.coverImage ? [{ url: data.coverImage, alt: data.coverAlt ?? data.title }] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadArticle(slug);
  if (result.notFound) notFound();
  return <ArticleView slug={slug} initialData={result.data} />;
}
