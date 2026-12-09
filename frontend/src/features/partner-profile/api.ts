import type { PartnerProfile, UpdatePartnerProfileInput } from "@viajar/contracts";
import { http } from "@/lib/http";

export async function getPartnerProfile(): Promise<PartnerProfile> {
  const { data } = await http.get<PartnerProfile>("/partner/profile");
  return data;
}

export async function updatePartnerProfile(input: UpdatePartnerProfileInput): Promise<PartnerProfile> {
  const { data } = await http.patch<PartnerProfile>("/partner/profile", input);
  return data;
}
