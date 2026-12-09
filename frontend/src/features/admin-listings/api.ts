import type { AdminListing, ListingType, Paginated, PartnerAccommodation, PartnerExperience, RejectListingInput } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminListingListParams } from "./keys";

export type AdminListingDetail = { type: "accommodation"; data: PartnerAccommodation } | { type: "experience"; data: PartnerExperience };

export type ModerationAction = "approve" | "reject" | "suspend" | "reinstate";

const segment: Record<ListingType, string> = { accommodation: "accommodations", experience: "experiences" };

export async function listAdminListings(params: AdminListingListParams): Promise<Paginated<AdminListing>> {
  const { data } = await http.get<Paginated<AdminListing>>("/admin/listings", {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      type: params.type ?? "all",
      ...(params.status ? { status: params.status } : {}),
      ...(params.q ? { q: params.q } : {}),
    },
  });
  return data;
}

export async function fetchAdminListing(type: ListingType, id: string): Promise<AdminListingDetail> {
  if (type === "accommodation") {
    const { data } = await http.get<PartnerAccommodation>(`/admin/accommodations/${id}`);
    return { type, data };
  }
  const { data } = await http.get<PartnerExperience>(`/admin/experiences/${id}`);
  return { type, data };
}

export async function moderateListing(type: ListingType, id: string, action: ModerationAction, input?: RejectListingInput): Promise<void> {
  await http.post(`/admin/${segment[type]}/${id}/${action}`, action === "reject" || action === "suspend" ? input : undefined);
}
