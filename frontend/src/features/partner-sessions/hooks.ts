"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BulkSessionsInput, CreateSessionInput, UpdateSessionInput } from "@viajar/contracts";
import { partnerListingKeys } from "@/features/partner-listings/keys";
import * as sessionsApi from "./api";
import { partnerSessionKeys, type SessionRangeParams } from "./keys";

export function useSessionsQuery(experienceId: string, params: SessionRangeParams) {
  return useQuery({
    queryKey: partnerSessionKeys.list(experienceId, params),
    queryFn: () => sessionsApi.listSessions(experienceId, params),
    placeholderData: keepPreviousData,
  });
}

function useSessionsInvalidation(experienceId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: partnerSessionKeys.experience(experienceId) });
    void queryClient.invalidateQueries({ queryKey: [...partnerListingKeys.experiences(), "list"] });
  };
}

export function useCreateSessionMutation(experienceId: string) {
  const invalidate = useSessionsInvalidation(experienceId);
  return useMutation({
    mutationFn: (input: CreateSessionInput) => sessionsApi.createSession(experienceId, input),
    onSuccess: invalidate,
    meta: { silentError: true },
  });
}

export function useBulkSessionsMutation(experienceId: string) {
  const invalidate = useSessionsInvalidation(experienceId);
  return useMutation({
    mutationFn: (input: BulkSessionsInput) => sessionsApi.createBulkSessions(experienceId, input),
    onSuccess: invalidate,
    meta: { silentError: true },
  });
}

export function useUpdateSessionMutation(experienceId: string) {
  const invalidate = useSessionsInvalidation(experienceId);
  return useMutation({
    mutationFn: ({ sessionId, input }: { sessionId: string; input: UpdateSessionInput }) => sessionsApi.updateSession(experienceId, sessionId, input),
    onSuccess: invalidate,
    meta: { silentError: true },
  });
}

export function useCancelSessionMutation(experienceId: string) {
  const invalidate = useSessionsInvalidation(experienceId);
  return useMutation({
    mutationFn: (sessionId: string) => sessionsApi.cancelSession(experienceId, sessionId),
    onSuccess: invalidate,
    meta: { silentError: true },
  });
}

export function useSessionParticipantsQuery(experienceId: string, sessionId: string | undefined) {
  return useQuery({
    queryKey: partnerSessionKeys.participants(experienceId, sessionId ?? ""),
    queryFn: () => sessionsApi.getSessionParticipants(experienceId, sessionId ?? ""),
    enabled: Boolean(sessionId),
  });
}
