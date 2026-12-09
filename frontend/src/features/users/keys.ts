import type { CategoryScope } from "@viajar/contracts";

export const userKeys = {
  all: ["users"] as const,
  profile: () => [...userKeys.all, "profile"] as const,
  interests: () => [...userKeys.all, "interests"] as const,
  categories: (scope: CategoryScope | "all") => ["categories", scope] as const,
};
