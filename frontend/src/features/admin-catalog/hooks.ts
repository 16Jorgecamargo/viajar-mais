"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminDestination,
  CategoryScope,
  CreateAmenityInput,
  CreateCategoryInput,
  CreateDestinationInput,
  PointOfInterestInput,
  UpdateAmenityInput,
  UpdateCategoryInput,
  UpdateDestinationInput,
  UpdatePointOfInterestInput,
  UpdateRegionInput,
} from "@viajar/contracts";
import * as api from "./api";
import { adminCatalogKeys, type AdminDestinationListParams } from "./keys";

export function useAdminDestinationsQuery(params: AdminDestinationListParams) {
  return useQuery({ queryKey: adminCatalogKeys.destinationList(params), queryFn: () => api.listDestinations(params), placeholderData: keepPreviousData });
}

export function useAdminDestinationQuery(id: string) {
  return useQuery({ queryKey: adminCatalogKeys.destination(id), queryFn: () => api.getDestination(id) });
}

function useDestinationSync() {
  const queryClient = useQueryClient();
  return (destination?: AdminDestination) => {
    if (destination) queryClient.setQueryData(adminCatalogKeys.destination(destination.id), destination);
    void queryClient.invalidateQueries({ queryKey: adminCatalogKeys.destinations() });
    void queryClient.invalidateQueries({ queryKey: adminCatalogKeys.regions() });
  };
}

export function useCreateDestinationMutation() {
  const sync = useDestinationSync();
  return useMutation({ mutationFn: (input: CreateDestinationInput) => api.createDestination(input), onSuccess: sync, meta: { silentError: true } });
}

export function useUpdateDestinationMutation(id: string) {
  const sync = useDestinationSync();
  return useMutation({ mutationFn: (input: UpdateDestinationInput) => api.updateDestination(id, input), onSuccess: sync, meta: { silentError: true } });
}

export function usePublishDestinationMutation() {
  const sync = useDestinationSync();
  return useMutation({ mutationFn: ({ id, published }: { id: string; published: boolean }) => api.setDestinationPublished(id, published), onSuccess: sync });
}

export function useFeatureDestinationMutation() {
  const sync = useDestinationSync();
  return useMutation({ mutationFn: ({ id, featured }: { id: string; featured: boolean }) => api.setDestinationFeatured(id, featured), onSuccess: sync });
}

function useDestinationRefresh(id: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminCatalogKeys.destination(id) });
    void queryClient.invalidateQueries({ queryKey: adminCatalogKeys.destinations() });
  };
}

export function useUploadDestinationPhotoMutation(id: string) {
  const refresh = useDestinationRefresh(id);
  return useMutation({
    mutationFn: ({ file, alt, onProgress }: { file: File; alt: string; onProgress?: (percent: number) => void }) => api.uploadDestinationPhoto(id, file, alt, onProgress),
    onSettled: refresh,
    meta: { silentError: true },
  });
}

export function useReorderDestinationPhotosMutation(id: string) {
  const refresh = useDestinationRefresh(id);
  return useMutation({ mutationFn: (photoIds: string[]) => api.reorderDestinationPhotos(id, photoIds), onSettled: refresh });
}

export function useDeleteDestinationPhotoMutation(id: string) {
  const refresh = useDestinationRefresh(id);
  return useMutation({ mutationFn: (photoId: string) => api.deleteDestinationPhoto(id, photoId), onSettled: refresh });
}

export function useCreatePointMutation(id: string) {
  const refresh = useDestinationRefresh(id);
  return useMutation({ mutationFn: (input: PointOfInterestInput) => api.createPoint(id, input), onSuccess: refresh, meta: { silentError: true } });
}

export function useUpdatePointMutation(id: string) {
  const refresh = useDestinationRefresh(id);
  return useMutation({
    mutationFn: ({ pointId, input }: { pointId: string; input: UpdatePointOfInterestInput }) => api.updatePoint(id, pointId, input),
    onSuccess: refresh,
    meta: { silentError: true },
  });
}

export function useDeletePointMutation(id: string) {
  const refresh = useDestinationRefresh(id);
  return useMutation({ mutationFn: (pointId: string) => api.deletePoint(id, pointId), onSettled: refresh });
}

export function useRegionsQuery() {
  return useQuery({ queryKey: adminCatalogKeys.regions(), queryFn: api.listRegions, staleTime: 5 * 60_000 });
}

export function useUpdateRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, input }: { code: string; input: UpdateRegionInput }) => api.updateRegion(code, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminCatalogKeys.regions() }),
    meta: { silentError: true },
  });
}

export function useCategoriesQuery(scope?: CategoryScope) {
  return useQuery({ queryKey: adminCatalogKeys.categoryList(scope), queryFn: () => api.listCategories(scope) });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCategoryInput) => api.createCategory(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCatalogKeys.categories() }),
    meta: { silentError: true },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCategoryInput }) => api.updateCategory(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminCatalogKeys.categories() });
      void queryClient.invalidateQueries({ queryKey: adminCatalogKeys.destinations() });
    },
    meta: { silentError: true },
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: api.deleteCategory, onSettled: () => queryClient.invalidateQueries({ queryKey: adminCatalogKeys.categories() }) });
}

export function useAmenitiesQuery() {
  return useQuery({ queryKey: adminCatalogKeys.amenities(), queryFn: api.listAmenities });
}

export function useCreateAmenityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAmenityInput) => api.createAmenity(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCatalogKeys.amenities() }),
    meta: { silentError: true },
  });
}

export function useUpdateAmenityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAmenityInput }) => api.updateAmenity(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCatalogKeys.amenities() }),
    meta: { silentError: true },
  });
}

export function useDeleteAmenityMutation() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: api.deleteAmenity, onSettled: () => queryClient.invalidateQueries({ queryKey: adminCatalogKeys.amenities() }) });
}
