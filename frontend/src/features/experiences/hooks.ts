"use client";

import { useQuery } from "@tanstack/react-query";
import type { ExperienceDetail } from "@viajar/contracts";
import * as experiencesApi from "./api";
import { experienceKeys } from "./keys";

export function useExperienceQuery(slug: string, initialData?: ExperienceDetail | null) {
  return useQuery({
    queryKey: experienceKeys.detail(slug),
    queryFn: () => experiencesApi.getExperience(slug),
    initialData: initialData ?? undefined,
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
  });
}
