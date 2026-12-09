import type { Article, ArticleSummary, NewsletterStatus, Paginated } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ArticleListParams, NewsletterAction } from "./keys";

export async function listArticles(params: ArticleListParams): Promise<Paginated<ArticleSummary>> {
  const { data } = await http.get<Paginated<ArticleSummary>>("/articles", { params });
  return data;
}

export async function getArticle(slug: string): Promise<Article> {
  const { data } = await http.get<Article>(`/articles/${encodeURIComponent(slug)}`);
  return data;
}

export async function resolveNewsletterToken(action: NewsletterAction, token: string): Promise<NewsletterStatus> {
  const { data } = await http.get<NewsletterStatus>(`/newsletter/${action}`, { params: { token } });
  return data;
}
