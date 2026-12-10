import { Injectable } from '@nestjs/common';
import { CancellationPolicy } from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { Reservation } from '../reservations/entities/reservation.entity';
import {
  localDate,
  paymentMethodLabels,
  policyDescriptions,
  RECEIPT_DISCLAIMER,
} from '../reservations/reservation-rules';
import { listingOf, reservationEnd, reservationStart } from '../reservations/reservation-view';
import { PaymentTransaction } from './entities/payment-transaction.entity';
import { Receipt } from './entities/receipt.entity';

export interface ReceiptPayment {
  transaction: PaymentTransaction;
  cardHolder: string | null;
}

@Injectable()
export class ReceiptIssuer {
  async issue(
    reservation: Reservation,
    paidCents: number,
    payment: ReceiptPayment | null,
    manager: EntityManager,
  ): Promise<Receipt> {
    const repository = manager.getRepository(Receipt);
    const existing = await repository.findOne({ where: { reservationId: reservation.id } });
    const issuedAt = new Date();
    const number = existing?.number ?? (await this.nextNumber(issuedAt, manager));
    const previousPayment = (existing?.snapshot?.payment as Record<string, unknown> | undefined) ?? null;
    const snapshot = this.buildSnapshot(reservation, number, issuedAt, paidCents, payment, previousPayment, !!existing);
    if (existing) {
      existing.snapshot = snapshot;
      existing.issuedAt = issuedAt;
      return repository.save(existing);
    }
    return repository.save(repository.create({ reservationId: reservation.id, number, issuedAt, snapshot }));
  }

  private async nextNumber(issuedAt: Date, manager: EntityManager): Promise<string> {
    const year = localDate(issuedAt).slice(0, 4);
    const prefix = `VJR-${year}-`;
    const last = await manager
      .getRepository(Receipt)
      .createQueryBuilder('receipt')
      .select('receipt.number', 'number')
      .where('receipt.number LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('receipt.number', 'DESC')
      .limit(1)
      .getRawOne<{ number: string }>();
    const sequence = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
    return `${prefix}${String(sequence).padStart(6, '0')}`;
  }

  private buildSnapshot(
    reservation: Reservation,
    number: string,
    issuedAt: Date,
    paidCents: number,
    payment: ReceiptPayment | null,
    previousPayment: Record<string, unknown> | null,
    reissued: boolean,
  ): Record<string, unknown> {
    const listing = listingOf(reservation);
    const policy = reservation.cancellationPolicy as CancellationPolicy;
    return {
      receiptNumber: number,
      reservationCode: reservation.code,
      kind: reservation.kind,
      status: reservation.status,
      issuedAt: issuedAt.toISOString(),
      reissued,
      payer: { name: reservation.user?.name ?? null, email: reservation.user?.email ?? null },
      listing: {
        id: listing.id,
        name: listing.name,
        kind: listing.kind,
        destination: listing.destinationName,
        location: listing.location,
      },
      partner: { tradeName: listing.partnerTradeName },
      schedule: {
        checkIn: reservation.checkIn,
        checkOut: reservation.checkOut,
        nights: reservation.nights,
        guests: reservation.guests,
        startsAt: reservationStart(reservation).toISOString(),
        endsAt: reservationEnd(reservation).toISOString(),
      },
      items: (reservation.items ?? []).map((item) => ({
        label: item.label,
        quantity: item.quantity,
        nights: item.nights,
        unitPriceCents: item.unitPriceCents,
        totalCents: item.lineTotalCents,
      })),
      amounts: {
        subtotalCents: reservation.subtotalCents,
        discountCents: reservation.discountCents,
        totalCents: reservation.totalCents,
        paidCents,
        couponCode: reservation.coupon?.code ?? null,
      },
      payment: payment
        ? {
            method: payment.transaction.method,
            methodLabel: paymentMethodLabels[payment.transaction.method] ?? payment.transaction.method,
            reference: payment.transaction.reference,
            cardHolder: payment.cardHolder,
            cardLastDigits: payment.transaction.cardLastDigits,
            cardBrand: payment.transaction.cardBrand,
            processedAt: new Date(payment.transaction.processedAt).toISOString(),
          }
        : previousPayment,
      cancellationPolicy: { code: policy, description: policyDescriptions[policy] },
      disclaimer: RECEIPT_DISCLAIMER,
    };
  }
}
