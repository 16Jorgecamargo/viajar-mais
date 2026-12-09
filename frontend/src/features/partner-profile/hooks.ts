"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SessionUser, UpdatePartnerProfileInput } from "@viajar/contracts";
import { authKeys } from "@/features/auth/keys";
import { partnerDashboardKeys } from "@/features/partner-dashboard/keys";
import { useSessionStore } from "@/stores/session";
import * as profileApi from "./api";
import { partnerProfileKeys } from "./keys";

export function usePartnerProfileQuery() {
  return useQuery({ queryKey: partnerProfileKeys.profile(), queryFn: profileApi.getPartnerProfile });
}

export function useUpdatePartnerProfileMutation() {
  const queryClient = useQueryClient();
  const setUser = useSessionStore((state) => state.setUser);
  return useMutation({
    mutationFn: (input: UpdatePartnerProfileInput) => profileApi.updatePartnerProfile(input),
    onSuccess: (saved) => {
      queryClient.setQueryData(partnerProfileKeys.profile(), saved);
      void queryClient.invalidateQueries({ queryKey: partnerDashboardKeys.dashboard() });
      const current = queryClient.getQueryData<SessionUser | null>(authKeys.me());
      if (current?.partner) {
        const next: SessionUser = { ...current, partner: { ...current.partner, tradeName: saved.tradeName } };
        queryClient.setQueryData(authKeys.me(), next);
        setUser(next);
      }
    },
    meta: { silentError: true },
  });
}
