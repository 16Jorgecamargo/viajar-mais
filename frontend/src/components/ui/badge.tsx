import { cva, type VariantProps } from "class-variance-authority";
import type { ListingStatus, PaymentStatus, ReservationStatus } from "@viajar/contracts";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const badgeVariants = cva(
  "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[0.5rem_0.5rem_0.5rem_0.15rem] border px-2.5 text-[0.88rem] font-semibold leading-none [&_svg]:size-3.5",
  {
    variants: {
      tone: {
        neutral: "border-cream-500 bg-cream-300 text-ink-soft",
        forest: "border-forest-900 bg-forest-900 text-cream-200",
        success: "border-moss-600/40 bg-moss-100 text-moss-800",
        warning: "border-orange-500/45 bg-warning-100 text-warning-800",
        danger: "border-danger-600/35 bg-danger-100 text-danger-700",
        info: "border-petrol-700/35 bg-petrol-100 text-petrol-800",
        clay: "border-terracotta-700 bg-terracotta-600 text-white",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

interface StatusMeta {
  label: string;
  tone: BadgeTone;
}

export const reservationStatusMeta: Record<ReservationStatus, StatusMeta> = {
  pending_payment: { label: "Aguardando pagamento", tone: "warning" },
  confirmed: { label: "Confirmada", tone: "success" },
  completed: { label: "Concluída", tone: "info" },
  cancelled: { label: "Cancelada", tone: "danger" },
};

export const listingStatusMeta: Record<ListingStatus, StatusMeta> = {
  draft: { label: "Rascunho", tone: "neutral" },
  pending_review: { label: "Em análise", tone: "warning" },
  published: { label: "Publicado", tone: "success" },
  rejected: { label: "Recusado", tone: "danger" },
  suspended: { label: "Suspenso", tone: "danger" },
};

export const paymentStatusMeta: Record<PaymentStatus, StatusMeta> = {
  approved: { label: "Aprovado", tone: "success" },
  declined: { label: "Recusado", tone: "danger" },
  refunded: { label: "Estornado", tone: "info" },
};

export function ReservationStatusBadge({ status, className }: { status: ReservationStatus; className?: string }) {
  const meta = reservationStatusMeta[status];
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

export function ListingStatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  const meta = listingStatusMeta[status];
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}
