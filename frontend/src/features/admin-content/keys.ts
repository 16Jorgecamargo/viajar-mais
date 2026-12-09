import type { ArticleStatus, Season } from "@viajar/contracts";

export interface AdminArticleListParams {
  q?: string;
  status?: ArticleStatus;
  page: number;
  pageSize: number;
}

export interface AdminPromotionListParams {
  season?: Season;
  active?: "true" | "false";
  page: number;
  pageSize: number;
}

export interface AdminCouponListParams {
  code?: string;
  active?: "true" | "false";
  page: number;
  pageSize: number;
}

export const adminContentKeys = {
  all: ["admin-content"] as const,
  articles: () => [...adminContentKeys.all, "articles"] as const,
  articleList: (params: AdminArticleListParams) => [...adminContentKeys.articles(), "list", params] as const,
  article: (id: string) => [...adminContentKeys.articles(), "detail", id] as const,
  promotions: () => [...adminContentKeys.all, "promotions"] as const,
  promotionList: (params: AdminPromotionListParams) => [...adminContentKeys.promotions(), params] as const,
  coupons: () => [...adminContentKeys.all, "coupons"] as const,
  couponList: (params: AdminCouponListParams) => [...adminContentKeys.coupons(), params] as const,
  destinationOptions: (q: string) => [...adminContentKeys.all, "destination-options", q] as const,
};
