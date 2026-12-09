export interface ArticleListParams {
  q?: string;
  page: number;
  pageSize: number;
}

export type NewsletterAction = "confirm" | "unsubscribe";

export const contentKeys = {
  all: ["content"] as const,
  articles: (params: ArticleListParams) => [...contentKeys.all, "articles", params] as const,
  article: (slug: string) => [...contentKeys.all, "article", slug] as const,
  newsletter: (action: NewsletterAction, token: string) => [...contentKeys.all, "newsletter", action, token] as const,
};
