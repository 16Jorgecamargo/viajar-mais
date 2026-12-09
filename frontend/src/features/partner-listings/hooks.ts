"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AccommodationInput,
  AvailabilityCalendar,
  AvailabilityRangeUpdate,
  CategoryScope,
  ExperienceInput,
  PartnerAccommodation,
  PartnerExperience,
  PartnerUnitList,
  PhotoList,
  UnitInput,
  UpdateAccommodationInput,
  UpdateExperienceInput,
  UpdateUnitInput,
} from "@viajar/contracts";
import * as listingsApi from "./api";
import { partnerListingKeys, type ListingKind, type ListingListParams } from "./keys";

export function useAccommodationsQuery(params: ListingListParams, enabled = true) {
  return useQuery({
    enabled,
    queryKey: partnerListingKeys.accommodationList(params),
    queryFn: () => listingsApi.listAccommodations(params),
    placeholderData: keepPreviousData,
  });
}

export function useAccommodationQuery(id: string | undefined) {
  return useQuery({
    queryKey: partnerListingKeys.accommodation(id ?? ""),
    queryFn: () => listingsApi.getAccommodation(id ?? ""),
    enabled: Boolean(id),
  });
}

export function useCreateAccommodationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AccommodationInput) => listingsApi.createAccommodation(input),
    onSuccess: (created) => {
      queryClient.setQueryData(partnerListingKeys.accommodation(created.id), created);
      void queryClient.invalidateQueries({ queryKey: [...partnerListingKeys.accommodations(), "list"] });
    },
    meta: { silentError: true },
  });
}

export function useUpdateAccommodationMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateAccommodationInput) => listingsApi.updateAccommodation(id, input),
    onSuccess: (saved) => {
      queryClient.setQueryData(partnerListingKeys.accommodation(id), saved);
      void queryClient.invalidateQueries({ queryKey: [...partnerListingKeys.accommodations(), "list"] });
    },
    meta: { silentError: true },
  });
}

export function useSetAmenitiesMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (amenityIds: string[]) => listingsApi.setAccommodationAmenities(id, amenityIds),
    onSuccess: (saved) => queryClient.setQueryData(partnerListingKeys.accommodation(id), saved),
  });
}

export function useUnitsQuery(accommodationId: string | undefined) {
  return useQuery({
    queryKey: partnerListingKeys.units(accommodationId ?? ""),
    queryFn: () => listingsApi.listUnits(accommodationId ?? ""),
    enabled: Boolean(accommodationId),
  });
}

function useUnitsInvalidation(accommodationId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: partnerListingKeys.accommodation(accommodationId) });
    void queryClient.invalidateQueries({ queryKey: [...partnerListingKeys.accommodations(), "list"] });
  };
}

export function useCreateUnitMutation(accommodationId: string) {
  const queryClient = useQueryClient();
  const invalidate = useUnitsInvalidation(accommodationId);
  return useMutation({
    mutationFn: (input: UnitInput) => listingsApi.createUnit(accommodationId, input),
    onSuccess: (unit) => {
      queryClient.setQueryData<PartnerUnitList>(partnerListingKeys.units(accommodationId), (current) =>
        current ? { data: [...current.data, unit] } : current,
      );
      invalidate();
    },
    meta: { silentError: true },
  });
}

export function useUpdateUnitMutation(accommodationId: string) {
  const queryClient = useQueryClient();
  const invalidate = useUnitsInvalidation(accommodationId);
  return useMutation({
    mutationFn: ({ unitId, input }: { unitId: string; input: UpdateUnitInput }) => listingsApi.updateUnit(accommodationId, unitId, input),
    onSuccess: (unit) => {
      queryClient.setQueryData<PartnerUnitList>(partnerListingKeys.units(accommodationId), (current) =>
        current ? { data: current.data.map((item) => (item.id === unit.id ? unit : item)) } : current,
      );
      invalidate();
    },
    meta: { silentError: true },
  });
}

export function useDeleteUnitMutation(accommodationId: string) {
  const queryClient = useQueryClient();
  const invalidate = useUnitsInvalidation(accommodationId);
  return useMutation({
    mutationFn: (unitId: string) => listingsApi.deleteUnit(accommodationId, unitId),
    onSuccess: (_result, unitId) => {
      queryClient.setQueryData<PartnerUnitList>(partnerListingKeys.units(accommodationId), (current) =>
        current ? { data: current.data.filter((item) => item.id !== unitId) } : current,
      );
      invalidate();
    },
    meta: { silentError: true },
  });
}

export function useUnitAvailabilityQuery(unitId: string | undefined, from: string, to: string) {
  return useQuery({
    queryKey: partnerListingKeys.availability(unitId ?? "", from, to),
    queryFn: () => listingsApi.getUnitAvailability(unitId ?? "", from, to),
    enabled: Boolean(unitId),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateAvailabilityMutation(unitId: string) {
  const queryClient = useQueryClient();
  const prefix = partnerListingKeys.availabilityFor(unitId);
  return useMutation({
    mutationFn: ({ input }: { input: AvailabilityRangeUpdate; basePriceCents: number }) => listingsApi.updateUnitAvailability(unitId, input),
    onMutate: async ({ input, basePriceCents }) => {
      await queryClient.cancelQueries({ queryKey: prefix });
      const snapshot = queryClient.getQueriesData<AvailabilityCalendar>({ queryKey: prefix });
      queryClient.setQueriesData<AvailabilityCalendar>({ queryKey: prefix }, (current) => {
        if (!current) return current;
        return {
          ...current,
          days: current.days.map((day) => {
            if (day.date < input.from || day.date > input.to) return day;
            const next = { ...day };
            if (input.priceCents !== undefined) {
              next.priceCents = input.priceCents ?? basePriceCents;
              next.customPrice = input.priceCents !== null;
            }
            if (input.closed !== undefined) {
              next.closed = input.closed;
              next.availableUnits = input.closed ? 0 : Math.max(day.totalUnits - day.reservedUnits, 0);
            }
            return next;
          }),
        };
      });
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: prefix }),
    meta: { silentError: true },
  });
}

export function useExperiencesQuery(params: ListingListParams, enabled = true) {
  return useQuery({
    enabled,
    queryKey: partnerListingKeys.experienceList(params),
    queryFn: () => listingsApi.listExperiences(params),
    placeholderData: keepPreviousData,
  });
}

export function useExperienceQuery(id: string | undefined) {
  return useQuery({
    queryKey: partnerListingKeys.experience(id ?? ""),
    queryFn: () => listingsApi.getExperience(id ?? ""),
    enabled: Boolean(id),
  });
}

export function useCreateExperienceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ExperienceInput) => listingsApi.createExperience(input),
    onSuccess: (created) => {
      queryClient.setQueryData(partnerListingKeys.experience(created.id), created);
      void queryClient.invalidateQueries({ queryKey: [...partnerListingKeys.experiences(), "list"] });
    },
    meta: { silentError: true },
  });
}

export function useUpdateExperienceMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateExperienceInput) => listingsApi.updateExperience(id, input),
    onSuccess: (saved) => {
      queryClient.setQueryData(partnerListingKeys.experience(id), saved);
      void queryClient.invalidateQueries({ queryKey: [...partnerListingKeys.experiences(), "list"] });
    },
    meta: { silentError: true },
  });
}

function detailKey(kind: ListingKind, id: string) {
  return kind === "accommodation" ? partnerListingKeys.accommodation(id) : partnerListingKeys.experience(id);
}

function listRoot(kind: ListingKind) {
  return kind === "accommodation" ? partnerListingKeys.accommodations() : partnerListingKeys.experiences();
}

export function useSubmitListingMutation(kind: ListingKind, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => listingsApi.submitListing(kind, id),
    onSuccess: (saved) => {
      queryClient.setQueryData<PartnerAccommodation | PartnerExperience>(detailKey(kind, id), saved);
      void queryClient.invalidateQueries({ queryKey: [...listRoot(kind), "list"] });
    },
    meta: { silentError: true },
  });
}

export function useDeleteListingMutation(kind: ListingKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => listingsApi.deleteListing(kind, id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: detailKey(kind, id) });
      void queryClient.invalidateQueries({ queryKey: [...listRoot(kind), "list"] });
    },
    meta: { silentError: true },
  });
}

export function usePhotosQuery(kind: ListingKind, id: string) {
  return useQuery({ queryKey: partnerListingKeys.photos(kind, id), queryFn: () => listingsApi.listPhotos(kind, id) });
}

function usePhotoSideEffects(kind: ListingKind, id: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: detailKey(kind, id) });
    void queryClient.invalidateQueries({ queryKey: [...listRoot(kind), "list"] });
  };
}

export function useUploadPhotoMutation(kind: ListingKind, id: string) {
  const queryClient = useQueryClient();
  const sideEffects = usePhotoSideEffects(kind, id);
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress: (percent: number) => void }) => listingsApi.uploadPhoto(kind, id, file, onProgress),
    onSuccess: (photo) => {
      queryClient.setQueryData<PhotoList>(partnerListingKeys.photos(kind, id), (current) => (current ? { data: [...current.data, photo] } : current));
      sideEffects();
    },
    meta: { silentError: true },
  });
}

export function useReorderPhotosMutation(kind: ListingKind, id: string) {
  const queryClient = useQueryClient();
  const sideEffects = usePhotoSideEffects(kind, id);
  const key = partnerListingKeys.photos(kind, id);
  return useMutation({
    mutationFn: (photoIds: string[]) => listingsApi.reorderPhotos(kind, id, photoIds),
    onMutate: async (photoIds) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<PhotoList>(key);
      if (previous) {
        const byId = new Map(previous.data.map((photo) => [photo.id, photo]));
        const next = photoIds.map((photoId) => byId.get(photoId)).filter((photo) => photo !== undefined);
        queryClient.setQueryData<PhotoList>(key, { data: next.map((photo, index) => ({ ...photo, sortOrder: index })) });
      }
      return { previous };
    },
    onError: (_error, _photoIds, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(key, saved);
      sideEffects();
    },
  });
}

export function useDeletePhotoMutation(kind: ListingKind, id: string) {
  const queryClient = useQueryClient();
  const sideEffects = usePhotoSideEffects(kind, id);
  return useMutation({
    mutationFn: (photoId: string) => listingsApi.deletePhoto(kind, id, photoId),
    onSuccess: (_result, photoId) => {
      queryClient.setQueryData<PhotoList>(partnerListingKeys.photos(kind, id), (current) =>
        current ? { data: current.data.filter((photo) => photo.id !== photoId) } : current,
      );
      sideEffects();
    },
  });
}

export function useCategoriesQuery(scope: CategoryScope) {
  return useQuery({ queryKey: partnerListingKeys.categories(scope), queryFn: () => listingsApi.listCategories(scope), staleTime: 10 * 60_000 });
}

export function useAmenitiesQuery() {
  return useQuery({ queryKey: partnerListingKeys.amenities(), queryFn: listingsApi.listAmenities, staleTime: 10 * 60_000 });
}

export function useDestinationSearchQuery(q: string) {
  return useQuery({
    queryKey: partnerListingKeys.destinations(q),
    queryFn: () => listingsApi.searchDestinations(q),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
