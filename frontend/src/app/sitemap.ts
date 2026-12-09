import type { MetadataRoute } from "next";
import { absoluteUrl, serverGet } from "@/lib/server-api";

export const revalidate = 3600;

interface PageShape<T> {
  data: T[];
  meta: { totalPages: number };
}

interface SlugItem {
  slug: string;
  publishedAt?: string | null;
  updatedAt?: string;
}

const MAX_PAGES = 20;

async function collect(path: string): Promise<SlugItem[]> {
  const items: SlugItem[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await serverGet<PageShape<SlugItem>>(path, { query: { page, pageSize: 50 }, revalidate: 3600 });
    if (!data) break;
    items.push(...data.data);
    if (page >= data.meta.totalPages) break;
  }
  return items;
}

const staticRoutes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/explorar", priority: 0.9, changeFrequency: "daily" },
  { path: "/destinos", priority: 0.9, changeFrequency: "weekly" },
  { path: "/hospedagens", priority: 0.9, changeFrequency: "daily" },
  { path: "/experiencias", priority: 0.9, changeFrequency: "daily" },
  { path: "/roteiros", priority: 0.6, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/seja-parceiro", priority: 0.5, changeFrequency: "monthly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [destinations, accommodations, experiences, articles, itineraries] = await Promise.all([
    collect("/destinations"),
    collect("/accommodations"),
    collect("/experiences"),
    collect("/articles"),
    collect("/itineraries/public"),
  ]);
  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: absoluteUrl(route.path),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
  const dynamic = (prefix: string, items: SlugItem[], priority: number): MetadataRoute.Sitemap =>
    items.map((item) => ({
      url: absoluteUrl(`${prefix}/${item.slug}`),
      lastModified: item.updatedAt ?? item.publishedAt ?? undefined,
      changeFrequency: "weekly",
      priority,
    }));
  return [
    ...entries,
    ...dynamic("/destinos", destinations, 0.8),
    ...dynamic("/hospedagens", accommodations, 0.8),
    ...dynamic("/experiencias", experiences, 0.8),
    ...dynamic("/blog", articles, 0.6),
    ...dynamic("/roteiros", itineraries, 0.5),
  ];
}
