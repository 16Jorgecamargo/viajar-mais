import type { CancellationPolicy, ListingType } from "@viajar/contracts";

export const listingTypeLabels: Record<ListingType, string> = {
  accommodation: "Hospedagem",
  experience: "Experiência",
};

export const cancellationPolicyLabels: Record<CancellationPolicy, string> = {
  flexible: "Flexível",
  moderate: "Moderada",
  strict: "Rígida",
};

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
