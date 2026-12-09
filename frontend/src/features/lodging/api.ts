import type { AccommodationDetail, AvailabilityCalendar } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { StayParams } from "./keys";

export async function getAccommodation(slug: string, stay: StayParams): Promise<AccommodationDetail> {
  const { data } = await http.get<AccommodationDetail>(`/accommodations/${encodeURIComponent(slug)}`, { params: stay });
  return data;
}

export async function getAvailability(slug: string, unitId: string, from: string, to: string): Promise<AvailabilityCalendar> {
  const { data } = await http.get<AvailabilityCalendar>(`/accommodations/${encodeURIComponent(slug)}/availability`, { params: { unitId, from, to } });
  return data;
}
