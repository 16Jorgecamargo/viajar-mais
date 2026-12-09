"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FavoriteIds, FavoriteTarget } from "@viajar/contracts";
import { useSessionStore } from "@/stores/session";
import * as favoritesApi from "./api";
import { favoriteKeys } from "./keys";

const idField = { accommodation: "accommodationIds", experience: "experienceIds" } as const;

export function useFavoriteIdsQuery() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({ queryKey: favoriteKeys.ids(), queryFn: favoritesApi.fetchFavoriteIds, enabled: authenticated, staleTime: 60_000 });
}

export function useIsFavorite(target: FavoriteTarget, id: string): boolean {
  const { data } = useFavoriteIdsQuery();
  return Boolean(data?.[idField[target]].includes(id));
}

interface ToggleVariables {
  target: FavoriteTarget;
  id: string;
  favorite: boolean;
}

function applyToggle(current: FavoriteIds | undefined, { target, id, favorite }: ToggleVariables): FavoriteIds {
  const base: FavoriteIds = current ?? { accommodationIds: [], experienceIds: [] };
  const field = idField[target];
  const without = base[field].filter((value) => value !== id);
  return { ...base, [field]: favorite ? [...without, id] : without };
}

export function useToggleFavoriteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ target, id, favorite }: ToggleVariables) => (favorite ? favoritesApi.addFavorite(target, id) : favoritesApi.removeFavorite(target, id)),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: favoriteKeys.ids() });
      const previous = queryClient.getQueryData<FavoriteIds>(favoriteKeys.ids());
      queryClient.setQueryData<FavoriteIds>(favoriteKeys.ids(), applyToggle(previous, variables));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(favoriteKeys.ids(), context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: favoriteKeys.all }),
  });
}
