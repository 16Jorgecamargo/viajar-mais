import type { ReservationSummary } from "@viajar/contracts";
import { formatDate } from "@/lib/format";

export function scheduleLabel(reservation: Pick<ReservationSummary, "kind" | "checkIn" | "checkOut" | "startsAt" | "nights">): string {
  if (reservation.kind === "lodging" && reservation.checkIn && reservation.checkOut) {
    const nights = reservation.nights ?? 0;
    return `${formatDate(reservation.checkIn, "d MMM")} – ${formatDate(reservation.checkOut, "d MMM yyyy")} · ${nights} ${nights === 1 ? "noite" : "noites"}`;
  }
  if (reservation.startsAt) return formatDate(reservation.startsAt, "EEE, d 'de' MMM yyyy 'às' HH:mm");
  return "Data a confirmar";
}

export function peopleLabel(reservation: Pick<ReservationSummary, "kind" | "guests">): string {
  if (reservation.kind === "lodging") return `${reservation.guests} ${reservation.guests === 1 ? "hóspede" : "hóspedes"}`;
  return `${reservation.guests} ${reservation.guests === 1 ? "participante" : "participantes"}`;
}

export function listingHref(listing: { kind: "lodging" | "experience"; slug: string }): string {
  return listing.kind === "lodging" ? `/hospedagens/${listing.slug}` : `/experiencias/${listing.slug}`;
}
