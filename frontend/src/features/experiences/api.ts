import type { ExperienceDetail } from "@viajar/contracts";
import { http } from "@/lib/http";

export async function getExperience(slug: string): Promise<ExperienceDetail> {
  const { data } = await http.get<ExperienceDetail>(`/experiences/${encodeURIComponent(slug)}`);
  return data;
}
