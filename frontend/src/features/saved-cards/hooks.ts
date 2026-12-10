"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SavedCardInput, SavedCardUpdateInput } from "@viajar/contracts";
import { useSessionStore } from "@/stores/session";
import * as savedCardsApi from "./api";
import { savedCardKeys } from "./keys";

export const SAVED_CARDS_LIMIT = 5;

export function useSavedCardsQuery() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({ queryKey: savedCardKeys.list(), queryFn: savedCardsApi.listSavedCards, enabled: authenticated });
}

export function useCreateSavedCardMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SavedCardInput) => savedCardsApi.createSavedCard(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: savedCardKeys.all }),
    meta: { silentError: true },
  });
}

export function useRenameSavedCardMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: SavedCardUpdateInput }) => savedCardsApi.updateSavedCard(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: savedCardKeys.all }),
    meta: { silentError: true },
  });
}

export function useDeleteSavedCardMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => savedCardsApi.deleteSavedCard(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: savedCardKeys.all }),
    meta: { silentError: true },
  });
}
