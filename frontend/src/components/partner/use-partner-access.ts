"use client";

import { useSessionStore } from "@/stores/session";

export function usePartnerAccess() {
  const user = useSessionStore((state) => state.user);
  const status = useSessionStore((state) => state.status);
  const roles = user?.roles ?? [];
  const lodging = roles.includes("lodging_owner");
  const experience = roles.includes("experience_provider");
  return { user, status, lodging, experience, isPartner: lodging || experience, ready: status === "authenticated" || status === "anonymous" };
}
