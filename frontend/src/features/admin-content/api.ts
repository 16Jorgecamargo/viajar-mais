import type {
  AdminArticle,
  CouponInput,
  CouponUpdateInput,
  CouponView,
  CreateArticleInput,
  CreatePromotionInput,
  DestinationPage,
  Paginated,
  Promotion,
  UpdateArticleInput,
  UpdatePromotionInput,
} from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminArticleListParams, AdminCouponListParams, AdminPromotionListParams } from "./keys";

function clean<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== "")) as Partial<T>;
}

export async function listArticles(params: AdminArticleListParams): Promise<Paginated<AdminArticle>> {
  const { data } = await http.get<Paginated<AdminArticle>>("/admin/articles", { params: clean(params) });
  return data;
}

export async function getArticle(id: string): Promise<AdminArticle> {
  const { data } = await http.get<AdminArticle>(`/admin/articles/${id}`);
  return data;
}

export async function createArticle(input: CreateArticleInput): Promise<AdminArticle> {
  const { data } = await http.post<AdminArticle>("/admin/articles", input);
  return data;
}

export async function updateArticle(id: string, input: UpdateArticleInput): Promise<AdminArticle> {
  const { data } = await http.patch<AdminArticle>(`/admin/articles/${id}`, input);
  return data;
}

export async function deleteArticle(id: string): Promise<void> {
  await http.delete(`/admin/articles/${id}`);
}

export async function listPromotions(params: AdminPromotionListParams): Promise<Paginated<Promotion>> {
  const { data } = await http.get<Paginated<Promotion>>("/admin/promotions", { params: clean(params) });
  return data;
}

export async function createPromotion(input: CreatePromotionInput): Promise<Promotion> {
  const { data } = await http.post<Promotion>("/admin/promotions", input);
  return data;
}

export async function updatePromotion(id: string, input: UpdatePromotionInput): Promise<Promotion> {
  const { data } = await http.patch<Promotion>(`/admin/promotions/${id}`, input);
  return data;
}

export async function deletePromotion(id: string): Promise<void> {
  await http.delete(`/admin/promotions/${id}`);
}

export async function listCoupons(params: AdminCouponListParams): Promise<Paginated<CouponView>> {
  const { data } = await http.get<Paginated<CouponView>>("/admin/coupons", { params: clean(params) });
  return data;
}

export async function createCoupon(input: CouponInput): Promise<CouponView> {
  const { data } = await http.post<CouponView>("/admin/coupons", input);
  return data;
}

export async function updateCoupon(id: string, input: CouponUpdateInput): Promise<CouponView> {
  const { data } = await http.patch<CouponView>(`/admin/coupons/${id}`, input);
  return data;
}


export async function searchDestinations(q: string): Promise<DestinationPage> {
  const { data } = await http.get<DestinationPage>("/admin/destinations", { params: clean({ q, pageSize: 12 }) });
  return data;
}
