import type { AdminPartner, MyPartnerResponse, Paginated, PartnerApplicationInput, PartnerProfile, RejectPartnerInput } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminPartnerListParams } from "./keys";

export async function fetchMyPartner(): Promise<PartnerProfile | null> {
  const { data } = await http.get<MyPartnerResponse>("/partners/me");
  return data.partner;
}

export async function applyForPartnership(input: PartnerApplicationInput): Promise<PartnerProfile> {
  const { data } = await http.post<PartnerProfile>("/partners/apply", input);
  return data;
}

export async function listAdminPartners(params: AdminPartnerListParams): Promise<Paginated<AdminPartner>> {
  const { data } = await http.get<Paginated<AdminPartner>>("/admin/partners", {
    params: { page: params.page, pageSize: params.pageSize, ...(params.status ? { status: params.status } : {}) },
  });
  return data;
}

export async function approvePartner(id: string): Promise<AdminPartner> {
  const { data } = await http.post<AdminPartner>(`/admin/partners/${id}/approve`);
  return data;
}

export async function rejectPartner(id: string, input: RejectPartnerInput): Promise<AdminPartner> {
  const { data } = await http.post<AdminPartner>(`/admin/partners/${id}/reject`, input);
  return data;
}
