"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RejectPartnerInput, SessionUser } from "@viajar/contracts";
import { authKeys } from "@/features/auth/keys";
import { useSessionStore } from "@/stores/session";
import * as partnersApi from "./api";
import { partnerKeys, type AdminPartnerListParams } from "./keys";

export function useMyPartnerQuery() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({ queryKey: partnerKeys.mine(), queryFn: partnersApi.fetchMyPartner, enabled: authenticated });
}

export function useApplyForPartnershipMutation() {
  const queryClient = useQueryClient();
  const setUser = useSessionStore((state) => state.setUser);
  return useMutation({
    mutationFn: partnersApi.applyForPartnership,
    onSuccess: (partner) => {
      queryClient.setQueryData(partnerKeys.mine(), partner);
      const current = queryClient.getQueryData<SessionUser | null>(authKeys.me());
      if (current) {
        const next: SessionUser = { ...current, partner: { id: partner.id, kind: partner.kind, status: partner.status, tradeName: partner.tradeName } };
        queryClient.setQueryData(authKeys.me(), next);
        setUser(next);
      }
    },
    meta: { silentError: true },
  });
}

export function useAdminPartnersQuery(params: AdminPartnerListParams) {
  return useQuery({
    queryKey: partnerKeys.adminList(params),
    queryFn: () => partnersApi.listAdminPartners(params),
    placeholderData: keepPreviousData,
  });
}

export function useApprovePartnerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: partnersApi.approvePartner,
    onSettled: () => queryClient.invalidateQueries({ queryKey: partnerKeys.adminLists() }),
  });
}

export function useRejectPartnerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RejectPartnerInput }) => partnersApi.rejectPartner(id, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: partnerKeys.adminLists() }),
    meta: { silentError: true },
  });
}
