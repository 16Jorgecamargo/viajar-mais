import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminTransaction,
  AdminTransactionListQuery,
  Paginated,
  PaymentListQuery,
  PaymentResult,
  PaymentTransactionView,
  PayReservationInput,
  ReceiptView,
} from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { NotificationsService } from '../notifications/notifications.service';
import { addDays, formatCents, instantAt } from '../reservations/reservation-rules';
import { isExpired, listingOf, toPaymentView, toReceiptView } from '../reservations/reservation-view';
import { ReservationsRepository } from '../reservations/reservations.repository';
import { paymentReference, ReservationsService } from '../reservations/reservations.service';
import { PaymentTransaction } from './entities/payment-transaction.entity';
import { PaymentsRepository } from './payments.repository';
import { ReceiptIssuer } from './receipt-issuer';
import { ChargeCard, SavedCardsService } from './saved-cards.service';

export const DECLINED_CARD_DIGITS = '0000';

export function isDeclined(card: ChargeCard | null): boolean {
  return card !== null && card.lastDigits === DECLINED_CARD_DIGITS;
}

type PayOutcome = { declined: true } | { declined: false; transaction: PaymentTransaction };

@Injectable()
export class PaymentsService {
  constructor(
    private readonly paymentsRepository: PaymentsRepository,
    private readonly reservationsRepository: ReservationsRepository,
    private readonly reservationsService: ReservationsService,
    private readonly receiptIssuer: ReceiptIssuer,
    private readonly notificationsService: NotificationsService,
    private readonly savedCardsService: SavedCardsService,
  ) {}

  async pay(user: AuthenticatedUser, code: string, input: PayReservationInput): Promise<PaymentResult> {
    const outcome = await this.reservationsRepository.transaction<PayOutcome>(async (manager) => {
      const reservation = await this.reservationsService.findOwned(user.id, code, manager);
      const now = new Date();
      if (reservation.status !== 'pending_payment') {
        throw new DomainException('RESERVATION_INVALID_STATE', 'Esta reserva não está aguardando pagamento.', HttpStatus.CONFLICT);
      }
      if (isExpired(reservation, now)) {
        throw new DomainException('RESERVATION_EXPIRED', 'O prazo de pagamento desta reserva terminou.', HttpStatus.CONFLICT);
      }
      const paidCents = await this.reservationsRepository.paidCents(reservation.id, manager);
      const dueCents = Math.max(0, reservation.totalCents - paidCents);
      const card = await this.chargeCard(user.id, input, manager);
      const declined = isDeclined(card);
      const transaction = await this.reservationsRepository.createPayment(
        {
          reservationId: reservation.id,
          type: 'charge',
          method: input.method,
          status: declined ? 'declined' : 'approved',
          amountCents: dueCents,
          reference: paymentReference('PAY'),
          cardLastDigits: card?.lastDigits ?? null,
          cardBrand: card?.brand ?? null,
          failureReason: declined ? 'Recusado pela simulação: cartão de demonstração terminado em 0000.' : null,
          processedAt: now,
        },
        manager,
      );
      if (declined) {
        await this.notificationsService.notify(
          user.id,
          {
            type: 'payment_declined',
            title: 'Pagamento recusado',
            body: `O pagamento da reserva ${reservation.code} foi recusado na simulação. Tente outro cartão ou método antes do prazo terminar.`,
            link: `/reservar/${reservation.code}`,
          },
          manager,
        );
        return { declined: true };
      }
      if (input.card && input.saveCard) {
        await this.savedCardsService.store(user.id, input.card, input.nickname, manager);
      }
      const firstConfirmation = paidCents === 0;
      await this.reservationsRepository.saveReservation(
        { id: reservation.id, status: 'confirmed', confirmedAt: now },
        manager,
      );
      const confirmed = (await this.reservationsRepository.findById(reservation.id, manager))!;
      await this.receiptIssuer.issue(
        confirmed,
        paidCents + dueCents,
        { transaction, cardHolder: card?.holder ?? null },
        manager,
      );
      await this.notificationsService.notify(
        user.id,
        {
          type: 'reservation_confirmed',
          title: 'Reserva confirmada',
          body: `Pagamento de ${formatCents(dueCents)} aprovado. A reserva ${reservation.code} em ${listingOf(confirmed).name} está confirmada e o comprovante já está disponível.`,
          link: `/conta/reservas/${reservation.code}`,
        },
        manager,
      );
      const partnerUserId = listingOf(confirmed).partnerUserId;
      if (firstConfirmation && partnerUserId) {
        await this.notificationsService.notify(
          partnerUserId,
          {
            type: 'reservation_confirmed',
            title: 'Nova reserva confirmada',
            body: `A reserva ${reservation.code} em ${listingOf(confirmed).name} foi paga e está confirmada.`,
            link: '/parceiro/reservas',
          },
          manager,
        );
      }
      return { declined: false, transaction };
    });
    if (outcome.declined) {
      throw new DomainException(
        'PAYMENT_DECLINED',
        'Pagamento recusado pela simulação. Cartões de demonstração terminados em 0000 são sempre recusados. Tente outro cartão ou método.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const reservation = await this.reservationsService.detail(user, code);
    return { transaction: toPaymentView(outcome.transaction, reservation.code), reservation };
  }

  private async chargeCard(userId: string, input: PayReservationInput, manager: EntityManager): Promise<ChargeCard | null> {
    if (input.method !== 'demo_card') return null;
    if (input.savedCardId) return this.savedCardsService.resolveForCharge(userId, input.savedCardId, manager);
    if (input.card) return this.savedCardsService.chargeCardFrom(input.card);
    throw new DomainException('CARD_INVALID', 'Informe os dados do cartão ou escolha um cartão salvo.', HttpStatus.BAD_REQUEST);
  }

  async receipt(user: AuthenticatedUser, code: string): Promise<ReceiptView> {
    const reservation = await this.reservationsService.findAccessible(user, code);
    const receipt = await this.reservationsRepository.findReceipt(reservation.id);
    if (!receipt) throw notFound('O comprovante fica disponível depois da confirmação do pagamento.');
    return toReceiptView(receipt, reservation.code);
  }

  async listMine(userId: string, query: PaymentListQuery): Promise<Paginated<PaymentTransactionView>> {
    const result = await this.paymentsRepository.list(
      { userId, type: query.type, status: query.status },
      query.page,
      query.pageSize,
    );
    return { data: result.data.map((payment) => toPaymentView(payment, payment.reservation.code)), meta: result.meta };
  }

  async listForAdmin(query: AdminTransactionListQuery): Promise<Paginated<AdminTransaction>> {
    const result = await this.paymentsRepository.list(
      {
        type: query.type,
        status: query.status,
        method: query.method,
        from: query.from ? instantAt(query.from, '00:00') : undefined,
        until: query.to ? instantAt(addDays(query.to, 1), '00:00') : undefined,
      },
      query.page,
      query.pageSize,
    );
    return {
      data: result.data.map((payment) => ({
        ...toPaymentView(payment, payment.reservation.code),
        customer: {
          id: payment.reservation.user.id,
          name: payment.reservation.user.name,
          email: payment.reservation.user.email,
        },
      })),
      meta: result.meta,
    };
  }
}
