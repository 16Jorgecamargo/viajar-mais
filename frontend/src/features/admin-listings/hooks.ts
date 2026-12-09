"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListingType, RejectListingInput } from "@viajar/contracts";
import * as api from "./api";
import { adminListingKeys, type AdminListingListParams } from "./keys";

export function useAdminListingsQuery(params: AdminListingListParams) {
  return useQuery({ queryKey: adminListingKeys.list(params), queryFn: () => api.listAdminListings(params), placeholderData: keepPreviousData });
}

export function useAdminListingQuery(type: ListingType | undefined, id: string | undefined) {
  return useQuery({
    queryKey: adminListingKeys.detail(type ?? "accommodation", id ?? ""),
    queryFn: () => api.fetchAdminListing(type as ListingType, id as string),
    enabled: Boolean(type && id),
  });
}

export interface ModerateVariables {
  type: ListingType;
  id: string;
  action: api.ModerationAction;
  input?: RejectListingInput;
}

export function useModerateListingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, id, action, input }: ModerateVariables) => api.moderateListing(type, id, action, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminListingKeys.all }),
  });
}
