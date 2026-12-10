"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SessionUser } from "@viajar/contracts";
import { useEffect } from "react";
import { onSessionExpired } from "@/lib/http";
import { useSessionStore } from "@/stores/session";
import * as authApi from "./api";
import { authKeys } from "./keys";

export function useMeQuery() {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: authApi.fetchMe,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useSessionSync() {
  const query = useMeQuery();
  const queryClient = useQueryClient();
  const setUser = useSessionStore((state) => state.setUser);
  const setStatus = useSessionStore((state) => state.setStatus);

  useEffect(() => {
    if (query.isPending) setStatus("loading");
    else if (query.isError) setStatus("anonymous");
    else setUser(query.data ?? null);
  }, [query.isPending, query.isError, query.data, setUser, setStatus]);

  useEffect(
    () =>
      onSessionExpired(() => {
        queryClient.setQueryData(authKeys.me(), null);
      }),
    [queryClient],
  );
}

function useStoreUser() {
  const queryClient = useQueryClient();
  const setUser = useSessionStore((state) => state.setUser);
  return (user: SessionUser | null) => {
    queryClient.setQueryData(authKeys.me(), user);
    setUser(user);
  };
}

export function useLoginMutation() {
  const storeUser = useStoreUser();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: storeUser,
    meta: { silentError: true },
  });
}

export function useRegisterMutation() {
  const storeUser = useStoreUser();
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (result) => {
      if (result.user) storeUser(result.user);
    },
    meta: { silentError: true },
  });
}

export function useVerifyEmailMutation() {
  const storeUser = useStoreUser();
  return useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: storeUser,
    meta: { silentError: true },
  });
}

export function useResendVerificationMutation() {
  return useMutation({ mutationFn: authApi.resendVerification, meta: { silentError: true } });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const clear = useSessionStore((state) => state.clear);
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clear();
      queryClient.setQueryData(authKeys.me(), null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== authKeys.all[0] });
    },
  });
}

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: authApi.forgotPassword, meta: { silentError: true } });
}

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: authApi.resetPassword, meta: { silentError: true } });
}

export function useChangePasswordMutation() {
  return useMutation({ mutationFn: authApi.changePassword, meta: { silentError: true } });
}

export function useRefreshSessionMutation() {
  const storeUser = useStoreUser();
  return useMutation({ mutationFn: authApi.refresh, onSuccess: storeUser });
}
