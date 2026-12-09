import type { ReservationSummary } from "@viajar/contracts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { pluralize } from "@/lib/format";

export function reservationWhen(reservation: ReservationSummary): string {
  if (reservation.kind === "lodging" && reservation.checkIn && reservation.checkOut) {
    return `${format(parseISO(reservation.checkIn), "d MMM", { locale: ptBR })} – ${format(parseISO(reservation.checkOut), "d MMM yyyy", { locale: ptBR })}`;
  }
  if (reservation.startsAt) return format(parseISO(reservation.startsAt), "d MMM yyyy 'às' HH:mm", { locale: ptBR });
  return "Data não informada";
}

export function reservationPeople(reservation: ReservationSummary): string {
  if (reservation.kind === "lodging") {
    const nights = reservation.nights ? ` · ${pluralize(reservation.nights, "noite", "noites")}` : "";
    return `${pluralize(reservation.guests, "hóspede", "hóspedes")}${nights}`;
  }
  return pluralize(reservation.guests, "participante", "participantes");
}
