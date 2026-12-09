export interface StayParams {
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}

export const lodgingKeys = {
  all: ["lodging"] as const,
  detail: (slug: string, stay: StayParams) => [...lodgingKeys.all, "detail", slug, stay] as const,
  availability: (slug: string, unitId: string, from: string, to: string) => [...lodgingKeys.all, "availability", slug, unitId, from, to] as const,
};
