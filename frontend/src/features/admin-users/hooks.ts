"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UpdateUserRolesInput, UpdateUserStatusInput } from "@viajar/contracts";
import { adminDashboardKeys } from "@/features/admin-dashboard/keys";
import * as api from "./api";
import { adminUserKeys, type AdminUserListParams } from "./keys";

export function useAdminUsersQuery(params: AdminUserListParams) {
  return useQuery({ queryKey: adminUserKeys.list(params), queryFn: () => api.listAdminUsers(params), placeholderData: keepPreviousData });
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserStatusInput }) => api.updateUserStatus(id, input),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminUserKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    },
  });
}

export function useUpdateUserRolesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserRolesInput }) => api.updateUserRoles(id, input),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: adminUserKeys.lists() }),
    meta: { silentError: true },
  });
}
