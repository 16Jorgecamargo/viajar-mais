import type { NotificationType } from "@viajar/contracts";
import {
  BadgeCheck,
  BadgeX,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  CircleDollarSign,
  Flag,
  Gift,
  Handshake,
  MessageSquareText,
  ShieldX,
  Sprout,
  Ticket,
  TicketCheck,
  type LucideIcon,
} from "lucide-react";

type MetaTone = "forest" | "moss" | "clay" | "petrol" | "danger";

interface NotificationTypeMeta {
  label: string;
  icon: LucideIcon;
  tone: MetaTone;
}

export const notificationTypeMeta: Record<NotificationType, NotificationTypeMeta> = {
  reservation_created: { label: "Reserva", icon: Ticket, tone: "petrol" },
  reservation_confirmed: { label: "Reserva confirmada", icon: TicketCheck, tone: "moss" },
  payment_declined: { label: "Pagamento", icon: CircleDollarSign, tone: "danger" },
  reservation_cancelled: { label: "Reserva cancelada", icon: CalendarX, tone: "danger" },
  reservation_changed: { label: "Reserva alterada", icon: CalendarClock, tone: "petrol" },
  reservation_completed: { label: "Viagem concluída", icon: CalendarCheck, tone: "moss" },
  reservation_expired: { label: "Reserva expirada", icon: CalendarX, tone: "clay" },
  review_received: { label: "Avaliação", icon: MessageSquareText, tone: "petrol" },
  review_reported: { label: "Denúncia", icon: Flag, tone: "clay" },
  partner_approved: { label: "Parceria aprovada", icon: Handshake, tone: "moss" },
  partner_rejected: { label: "Parceria recusada", icon: ShieldX, tone: "danger" },
  listing_approved: { label: "Anúncio aprovado", icon: BadgeCheck, tone: "moss" },
  listing_rejected: { label: "Anúncio recusado", icon: BadgeX, tone: "danger" },
  loyalty_points: { label: "Fidelidade", icon: Sprout, tone: "moss" },
  benefit_redeemed: { label: "Benefício", icon: Gift, tone: "clay" },
  system: { label: "Viajar+", icon: Bell, tone: "forest" },
};

export const notificationToneClass: Record<MetaTone, string> = {
  forest: "bg-forest-900 text-cream-200",
  moss: "relief-moss text-white",
  clay: "relief-clay text-white",
  petrol: "relief-petrol text-white",
  danger: "bg-danger-600 text-white",
};
