"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { Article } from "@viajar/contracts";
import * as contentApi from "./api";
import { contentKeys, type ArticleListParams, type NewsletterAction } from "./keys";

export function useArticlesQuery(params: ArticleListParams) {
  return useQuery({ queryKey: contentKeys.articles(params), queryFn: () => contentApi.listArticles(params), placeholderData: keepPreviousData });
}

export function useArticleQuery(slug: string, initialData?: Article | null) {
  return useQuery({ queryKey: contentKeys.article(slug), queryFn: () => contentApi.getArticle(slug), initialData: initialData ?? undefined, staleTime: 5 * 60_000 });
}

export function useNewsletterTokenQuery(action: NewsletterAction, token: string | null) {
  return useQuery({
    queryKey: contentKeys.newsletter(action, token ?? ""),
    queryFn: () => contentApi.resolveNewsletterToken(action, token ?? ""),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });
}
