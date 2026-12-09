import type { AdminUser, Paginated, UpdateUserRolesInput, UpdateUserStatusInput } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminUserListParams } from "./keys";

export async function listAdminUsers(params: AdminUserListParams): Promise<Paginated<AdminUser>> {
  const { data } = await http.get<Paginated<AdminUser>>("/admin/users", { params });
  return data;
}

export async function updateUserStatus(id: string, input: UpdateUserStatusInput): Promise<AdminUser> {
  const { data } = await http.patch<AdminUser>(`/admin/users/${id}/status`, input);
  return data;
}

export async function updateUserRoles(id: string, input: UpdateUserRolesInput): Promise<AdminUser> {
  const { data } = await http.put<AdminUser>(`/admin/users/${id}/roles`, input);
  return data;
}
