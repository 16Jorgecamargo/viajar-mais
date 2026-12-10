"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CouponInput, CouponUpdateInput, CreateArticleInput, CreatePromotionInput, UpdateArticleInput, UpdatePromotionInput } from "@viajar/contracts";
import { adminLoyaltyKeys } from "@/features/admin-loyalty/keys";
import * as api from "./api";
import { adminContentKeys, type AdminArticleListParams, type AdminCouponListParams, type AdminPromotionListParams } from "./keys";

export function useAdminArticlesQuery(params: AdminArticleListParams) {
  return useQuery({ queryKey: adminContentKeys.articleList(params), queryFn: () => api.listArticles(params), placeholderData: keepPreviousData });
}

export function useAdminArticleQuery(id: string | undefined) {
  return useQuery({ queryKey: adminContentKeys.article(id ?? ""), queryFn: () => api.getArticle(id as string), enabled: Boolean(id) });
}

export function useCreateArticleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateArticleInput) => api.createArticle(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminContentKeys.articles() }),
    meta: { silentError: true },
  });
}

export function useUpdateArticleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateArticleInput }) => api.updateArticle(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminContentKeys.articles() }),
    meta: { silentError: true },
  });
}

export function useDeleteArticleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteArticle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...adminContentKeys.articles(), "list"] }),
    meta: { successMessage: "Artigo excluído." },
  });
}

export function useAdminPromotionsQuery(params: AdminPromotionListParams) {
  return useQuery({ queryKey: adminContentKeys.promotionList(params), queryFn: () => api.listPromotions(params), placeholderData: keepPreviousData });
}

export function useSavePromotionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CreatePromotionInput | UpdatePromotionInput }) =>
      id ? api.updatePromotion(id, input as UpdatePromotionInput) : api.createPromotion(input as CreatePromotionInput),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminContentKeys.promotions() }),
    meta: { silentError: true },
  });
}

export function useTogglePromotionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api.updatePromotion(id, { active }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminContentKeys.promotions() }),
  });
}

export function useDeletePromotionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deletePromotion(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminContentKeys.promotions() }),
    meta: { successMessage: "Promoção excluída." },
  });
}

export function useAdminCouponsQuery(params: AdminCouponListParams) {
  return useQuery({ queryKey: adminContentKeys.couponList(params), queryFn: () => api.listCoupons(params), placeholderData: keepPreviousData });
}

export function useSaveCouponMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CouponInput | CouponUpdateInput }) =>
      id ? api.updateCoupon(id, input as CouponUpdateInput) : api.createCoupon(input as CouponInput),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminContentKeys.coupons() });
      void queryClient.invalidateQueries({ queryKey: adminContentKeys.promotions() });
      void queryClient.invalidateQueries({ queryKey: adminLoyaltyKeys.couponAnalytics() });
    },
    meta: { silentError: true },
  });
}

export function useToggleCouponMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api.updateCoupon(id, { active }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminContentKeys.coupons() });
      void queryClient.invalidateQueries({ queryKey: adminLoyaltyKeys.couponAnalytics() });
    },
  });
}


export function useDestinationOptionsQuery(q: string) {
  return useQuery({ queryKey: adminContentKeys.destinationOptions(q), queryFn: () => api.searchDestinations(q), placeholderData: keepPreviousData, staleTime: 60_000 });
}
