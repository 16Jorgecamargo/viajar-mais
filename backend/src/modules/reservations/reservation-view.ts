import {
  CardBrand,
  CancellationPolicy,
  CancellationPreview,
  PaymentMethod,
  PaymentStatus,
  PaymentTransactionView,
  PaymentType,
  ReceiptView,
  ReservationActions,
  ReservationDetail,
  ReservationKind,
  ReservationListing,
  ReservationStatus,
  ReservationSummary,
  ReviewStatus,
} from '@viajar/contracts';
import { PaymentTransaction } from '../payments/entities/payment-transaction.entity';
import { Receipt } from '../payments/entities/receipt.entity';
import { Review } from '../reviews/entities/review.entity';
import { Reservation } from './entities/reservation.entity';
import { instantAt, refundDecision } from './reservation-rules';
import { requiredIso, toIso } from './view-helpers';

export interface ListingInfo {
  id: string;
  kind: ReservationKind;
  name: string;
  slug: string;
  partnerId: string;
  partnerUserId: string | null;
  partnerTradeName: string | null;
  destinationName: string | null;
  location: string | null;
}

export function listingOf(reservation: Reservation): ListingInfo {
  if (reservation.kind === 'lodging' && reservation.accommodation) {
    const accommodation = reservation.accommodation;
    return {
      id: accommodation.id,
      kind: 'lodging',
      name: accommodation.name,
      slug: accommodation.slug,
      partnerId: accommodation.partnerId,
      partnerUserId: accommodation.partner?.userId ?? null,
      partnerTradeName: accommodation.partner?.tradeName ?? null,
      destinationName: accommodation.destination?.name ?? null,
      location: accommodation.address,
    };
  }
  const experience = reservation.experience;
  if (!experience) throw new Error(`Reservation ${reservation.id} has no listing loaded`);
  return {
    id: experience.id,
    kind: 'experience',
    name: experience.name,
    slug: experience.slug,
    partnerId: experience.partnerId,
    partnerUserId: experience.partner?.userId ?? null,
    partnerTradeName: experience.partner?.tradeName ?? null,
    destinationName: experience.destination?.name ?? null,
    location: experience.meetingPoint,
  };
}

function sessionOf(reservation: Reservation) {
  return reservation.items?.find((item) => item.session)?.session ?? null;
}

export function reservationStart(reservation: Reservation): Date {
  if (reservation.kind === 'experience') {
    const session = sessionOf(reservation);
    if (session) return new Date(session.startsAt);
  }
  return instantAt(reservation.checkIn as string, reservation.accommodation?.checkInTime ?? '14:00');
}

export function reservationEnd(reservation: Reservation): Date {
  if (reservation.kind === 'experience') {
    const session = sessionOf(reservation);
    if (session) return new Date(session.endsAt);
  }
  return instantAt(reservation.checkOut as string, reservation.accommodation?.checkOutTime ?? '11:00');
}

export function toPaymentView(payment: PaymentTransaction, reservationCode: string): PaymentTransactionView {
  return {
    id: payment.id,
    reservationId: payment.reservationId,
    reservationCode,
    type: payment.type as PaymentType,
    method: payment.method as PaymentMethod,
    status: payment.status as PaymentStatus,
    amountCents: payment.amountCents,
    reference: payment.reference,
    cardLastDigits: payment.cardLastDigits,
    cardBrand: (payment.cardBrand as CardBrand | null) ?? null,
    failureReason: payment.failureReason,
    processedAt: requiredIso(payment.processedAt),
  };
}

export function toReceiptView(receipt: Receipt, reservationCode: string): ReceiptView {
  return {
    id: receipt.id,
    number: receipt.number,
    reservationCode,
    issuedAt: requiredIso(receipt.issuedAt),
    snapshot: receipt.snapshot,
  };
}

export function toSummary(reservation: Reservation, coverImage: string | null): ReservationSummary {
  const listing = listingOf(reservation);
  const listingView: ReservationListing = {
    id: listing.id,
    kind: listing.kind,
    name: listing.name,
    slug: listing.slug,
    coverImage,
    destinationName: listing.destinationName,
    partnerTradeName: listing.partnerTradeName,
  };
  return {
    id: reservation.id,
    code: reservation.code,
    kind: reservation.kind as ReservationKind,
    status: reservation.status as ReservationStatus,
    listing: listingView,
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    nights: reservation.nights,
    guests: reservation.guests,
    startsAt: reservationStart(reservation).toISOString(),
    endsAt: reservationEnd(reservation).toISOString(),
    totalCents: reservation.totalCents,
    expiresAt: toIso(reservation.expiresAt),
    createdAt: requiredIso(reservation.createdAt),
    customer: reservation.user
      ? { id: reservation.user.id, name: reservation.user.name, email: reservation.user.email }
      : null,
  };
}

export function isExpired(reservation: Reservation, now: Date): boolean {
  return reservation.status === 'pending_payment' && !!reservation.expiresAt && new Date(reservation.expiresAt) <= now;
}

export function cancellationPreviewFor(reservation: Reservation, paidCents: number, now: Date): CancellationPreview | null {
  if (reservation.status !== 'pending_payment' && reservation.status !== 'confirmed') return null;
  const startsAt = reservationStart(reservation);
  if (startsAt <= now) return null;
  const policy = reservation.cancellationPolicy as CancellationPolicy;
  const decision = refundDecision(policy, paidCents, startsAt, now);
  return {
    policy,
    paidCents,
    refundCents: decision.refundCents,
    refundPercent: decision.percent,
    explanation: decision.explanation,
  };
}

export function actionsFor(reservation: Reservation, isOwner: boolean, hasReview: boolean, now: Date): ReservationActions {
  const startsInFuture = reservationStart(reservation) > now;
  const pendingOpen = reservation.status === 'pending_payment' && !isExpired(reservation, now);
  return {
    canPay: isOwner && pendingOpen,
    canCancel: isOwner && (pendingOpen || reservation.status === 'confirmed') && startsInFuture,
    canChange: isOwner && (pendingOpen || reservation.status === 'confirmed') && startsInFuture,
    canReview: isOwner && reservation.status === 'completed' && !hasReview,
  };
}

export interface DetailParts {
  reservation: Reservation;
  coverImage: string | null;
  payments: PaymentTransaction[];
  receipt: Receipt | null;
  review: Review | null;
  paidCents: number;
  isOwner: boolean;
  now: Date;
}

export function toDetail(parts: DetailParts): ReservationDetail {
  const { reservation, payments, receipt, review, paidCents, isOwner, now } = parts;
  return {
    ...toSummary(reservation, parts.coverImage),
    subtotalCents: reservation.subtotalCents,
    discountCents: reservation.discountCents,
    couponCode: reservation.coupon?.code ?? null,
    cancellationPolicy: reservation.cancellationPolicy as CancellationPolicy,
    cancellationReason: reservation.cancellationReason,
    refundCents: reservation.refundCents,
    paidCents,
    amountDueCents: reservation.status === 'pending_payment' ? Math.max(0, reservation.totalCents - paidCents) : 0,
    confirmedAt: toIso(reservation.confirmedAt),
    completedAt: toIso(reservation.completedAt),
    cancelledAt: toIso(reservation.cancelledAt),
    items: [...(reservation.items ?? [])]
      .sort((first, second) => first.label.localeCompare(second.label))
      .map((item) => ({
        id: item.id,
        label: item.label,
        unitId: item.unitId,
        sessionId: item.sessionId,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        nights: item.nights,
        lineTotalCents: item.lineTotalCents,
      })),
    payments: payments.map((payment) => toPaymentView(payment, reservation.code)),
    receipt: receipt ? toReceiptView(receipt, reservation.code) : null,
    review: review
      ? {
          id: review.id,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          status: review.status as ReviewStatus,
          createdAt: requiredIso(review.createdAt),
        }
      : null,
    cancellationPreview: cancellationPreviewFor(reservation, paidCents, now),
    actions: actionsFor(reservation, isOwner, !!review, now),
  };
}
