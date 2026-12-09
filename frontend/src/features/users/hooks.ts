"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CategoryScope, SessionUser, UserProfile } from "@viajar/contracts";
import { useState } from "react";
import { authKeys } from "@/features/auth/keys";
import { useSessionStore } from "@/stores/session";
import * as usersApi from "./api";
import { userKeys } from "./keys";

function useSessionPatch() {
  const queryClient = useQueryClient();
  const setUser = useSessionStore((state) => state.setUser);
  return (patch: Partial<Pick<SessionUser, "name" | "avatarUrl">>) => {
    const current = queryClient.getQueryData<SessionUser | null>(authKeys.me());
    if (!current) return;
    const next = { ...current, ...patch };
    queryClient.setQueryData(authKeys.me(), next);
    setUser(next);
  };
}

export function useProfileQuery() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({ queryKey: userKeys.profile(), queryFn: usersApi.fetchProfile, enabled: authenticated });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const patchSession = useSessionPatch();
  return useMutation({
    mutationFn: usersApi.updateProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(userKeys.profile(), profile);
      patchSession({ name: profile.name });
    },
    meta: { silentError: true },
  });
}

export function useAvatarUploadMutation() {
  const queryClient = useQueryClient();
  const patchSession = useSessionPatch();
  const [progress, setProgress] = useState(0);
  const mutation = useMutation({
    mutationFn: ({ blob, fileName }: { blob: Blob; fileName: string }) => {
      setProgress(0);
      return usersApi.uploadAvatar(blob, fileName, setProgress);
    },
    onSuccess: ({ avatarUrl }) => {
      queryClient.setQueryData<UserProfile>(userKeys.profile(), (profile) => (profile ? { ...profile, avatarUrl } : profile));
      patchSession({ avatarUrl });
    },
    meta: { silentError: true },
  });
  return { ...mutation, progress };
}

export function useInterestsQuery() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({ queryKey: userKeys.interests(), queryFn: usersApi.fetchInterests, enabled: authenticated });
}

export function useCategoryCatalogQuery(scope?: CategoryScope) {
  return useQuery({
    queryKey: userKeys.categories(scope ?? "all"),
    queryFn: () => usersApi.fetchCategoryCatalog(scope),
    staleTime: 10 * 60_000,
  });
}

export function useReplaceInterestsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: usersApi.replaceInterests,
    onSuccess: (interests) => queryClient.setQueryData(userKeys.interests(), interests),
  });
}

export function useExportDataMutation() {
  return useMutation({ mutationFn: usersApi.exportMyData });
}

export function useDeleteAccountMutation() {
  const queryClient = useQueryClient();
  const clear = useSessionStore((state) => state.clear);
  return useMutation({
    mutationFn: usersApi.deleteMyAccount,
    onSuccess: () => {
      clear();
      queryClient.setQueryData(authKeys.me(), null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== authKeys.all[0] });
    },
    meta: { silentError: true },
  });
}
