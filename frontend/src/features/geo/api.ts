import type { DestinationDetail, DestinationPage, RegionList } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { DestinationListParams } from "./keys";

export async function listRegions(): Promise<RegionList> {
  const { data } = await http.get<RegionList>("/regions");
  return data;
}

export async function listDestinations(params: DestinationListParams): Promise<DestinationPage> {
  const { data } = await http.get<DestinationPage>("/destinations", { params });
  return data;
}

export async function getDestination(slug: string): Promise<DestinationDetail> {
  const { data } = await http.get<DestinationDetail>(`/destinations/${encodeURIComponent(slug)}`);
  return data;
}
