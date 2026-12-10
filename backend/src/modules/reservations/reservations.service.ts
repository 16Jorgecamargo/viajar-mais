import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminReservationListQuery,
  CancellationPolicy,
  CancelReservationInput,
  ChangeReservationInput,
  CreateReservationInput,
  Paginated,
  PartnerReservationListQuery,
  QuoteRequest,
  QuoteResponse,
  ReservationDetail,
  ReservationKind,
  ReservationListQuery,
  ReservationSelection,
  ReservationSummary,
} from '@viajar/contracts';
import { PinoLogger } from 'nestjs-pino';
import { EntityManager } from 'typeorm';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { ExperienceSession } from '../experiences/entities/experience-session.entity';
import { Experience } from '../experiences/entities/experience.entity';
import { AccommodationUnit } from '../lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../lodging/entities/accommodation.entity';
import { Coupon } from '../loyalty/entities/coupon.entity';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ReceiptIssuer } from '../payments/receipt-issuer';
import { Reservation } from './entities/reservation.entity';
import {
  buildExperienceLine,
  buildLodgingLines,
  couponError,
  discountFor,
  enumerateNights,
  formatCents,
  formatDayMonth,
  localDate,
  localTime,
  MAX_NIGHTS,
  nightsBetween,
  PAYMENT_WINDOW_MINUTES,
  PricedLine,
  randomCode,
  refundDecision,
  sumLines,
} from './reservation-rules';
import { isExpired, listingOf, reservationStart, toDetail, toSummary } from './reservation-view';
import { ReservationFilter, ReservationsRepository } from './reservations.repository';
import { secureRandom } from './view-helpers';

interface PreparedSelection {
  kind: ReservationKind;
  listingId: string;
  listingName: string;
  partnerId: string;
  policy: CancellationPolicy;
  unit: AccommodationUnit | null;
  accommodation: Accommodation | null;
  session: ExperienceSession | null;
  experience: Experience | null;
  checkIn: string;
  checkOut: string;
  nights: number | null;
  guests: number;
  quantity: number;
  lines: PricedLine[];
  subtotalCents: number;
  available: boolean;
}

interface CouponOutcome {
  coupon: Coupon | null;
  discountCents: number;
  error: string | null;
}

interface CancelOptions {
  reason: string;
  refundCents: number;
}

const unavailableMessages: Record<ReservationKind, string> = {
  lodging: 'Não há mais disponibilidade para as datas escolhidas.',
  experience: 'Não há vagas suficientes nesta sessão.',
};

function unavailable(kind: ReservationKind) {
  return new DomainException('RESERVATION_UNAVAILABLE', unavailableMessages[kind], HttpStatus.CONFLICT);
}

function invalidState(message: string) {
  return new DomainException('RESERVATION_INVALID_STATE', message, HttpStatus.CONFLICT);
}

function reservationNotFound() {
  return notFound('Reserva não encontrada.');
}

function minutesFrom(now: Date, minutes: number): Date {
  return new Date(now.getTime() + minutes * 60_000);
}

export function paymentReference(prefix: 'PAY' | 'REF'): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomCode(8, secureRandom)}`;
}

@Injectable()
export class ReservationsService {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly loyaltyService: LoyaltyService,
    private readonly notificationsService: NotificationsService,
    private readonly receiptIssuer: ReceiptIssuer,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ReservationsService.name);
  }

  async quote(userId: string, input: QuoteRequest): Promise<QuoteResponse> {
    const manager = this.reservationsRepository.manager;
    const prepared = await this.prepare(input.selection, manager, new Date());
    await this.assertNotOwnListing(userId, prepared, manager);
    const coupon = input.couponCode
      ? await this.evaluateCoupon(input.couponCode, userId, prepared.subtotalCents, manager)
      : { coupon: null, discountCents: 0, error: null };
    return {
      kind: prepared.kind,
      available: prepared.available,
      nights: prepared.nights,
      lines: prepared.lines.map((line) => ({
        label: line.label,
        quantity: line.nights ? line.nights * line.quantity : line.quantity,
        unitPriceCents: line.unitPriceCents,
        totalCents: line.lineTotalCents,
      })),
      subtotalCents: prepared.subtotalCents,
      discountCents: coupon.discountCents,
      totalCents: prepared.subtotalCents - coupon.discountCents,
      cancellationPolicy: prepared.policy,
      couponApplied: coupon.coupon && !coupon.error ? coupon.coupon.code : null,
      couponError: coupon.error,
    };
  }

  async create(user: AuthenticatedUser, input: CreateReservationInput): Promise<{ created: boolean; reservation: ReservationDetail }> {
    const outcome = await this.reservationsRepository.transaction(async (manager) => {
      const existing = await this.reservationsRepository.findByIdempotencyKey(user.id, input.idempotencyKey, manager);
      if (existing) return { created: false, code: existing.code };
      const now = new Date();
      const prepared = await this.prepare(input.selection, manager, now);
      let coupon: CouponOutcome = { coupon: null, discountCents: 0, error: null };
      await this.assertNotOwnListing(user.id, prepared, manager);
      if (input.couponCode) {
        coupon = await this.evaluateCoupon(input.couponCode, user.id, prepared.subtotalCents, manager);
        if (coupon.error) {
          throw new DomainException('COUPON_INVALID', coupon.error, HttpStatus.UNPROCESSABLE_ENTITY);
        }
      }
      if (!prepared.available) throw unavailable(prepared.kind);
      if (coupon.coupon && !(await this.reservationsRepository.incrementCouponUse(coupon.coupon.id, manager))) {
        throw new DomainException('COUPON_INVALID', 'Este cupom já atingiu o limite de usos.', HttpStatus.UNPROCESSABLE_ENTITY);
      }
      await this.reserveInventory(prepared, now, manager);
      const code = await this.uniqueCode(manager);
      const reservation = await this.reservationsRepository.saveReservation(
        {
          code,
          userId: user.id,
          kind: prepared.kind,
          accommodationId: prepared.kind === 'lodging' ? prepared.listingId : null,
          experienceId: prepared.kind === 'experience' ? prepared.listingId : null,
          status: 'pending_payment',
          checkIn: prepared.checkIn,
          checkOut: prepared.checkOut,
          nights: prepared.nights,
          guests: prepared.guests,
          subtotalCents: prepared.subtotalCents,
          discountCents: coupon.discountCents,
          totalCents: prepared.subtotalCents - coupon.discountCents,
          couponId: coupon.coupon?.id ?? null,
          cancellationPolicy: prepared.policy,
          refundCents: 0,
          expiresAt: minutesFrom(now, PAYMENT_WINDOW_MINUTES),
          idempotencyKey: input.idempotencyKey,
        },
        manager,
      );
      await this.reservationsRepository.replaceItems(reservation.id, this.itemsFor(prepared), manager);
      await this.notificationsService.notify(
        user.id,
        {
          type: 'reservation_created',
          title: 'Reserva criada',
          body: `A reserva ${code} em ${prepared.listingName} está aguardando pagamento. Conclua em até ${PAYMENT_WINDOW_MINUTES} minutos para garantir a vaga.`,
          link: `/reservar/${code}`,
        },
        manager,
      );
      return { created: true, code };
    });
    return { created: outcome.created, reservation: await this.detail(user, outcome.code) };
  }

  async listMine(userId: string, query: ReservationListQuery): Promise<Paginated<ReservationSummary>> {
    return this.listSummaries({ userId, status: query.status, kind: query.kind }, query.page, query.pageSize);
  }

  async listForPartner(userId: string, query: PartnerReservationListQuery): Promise<Paginated<ReservationSummary>> {
    const partner = await this.reservationsRepository.findPartnerByUser(userId);
    if (!partner || partner.status !== 'approved') {
      return { data: [], meta: { page: query.page, pageSize: query.pageSize, total: 0, totalPages: 1 } };
    }
    return this.listSummaries(
      { partnerId: partner.id, status: query.status, listingId: query.listingId, from: query.from, to: query.to },
      query.page,
      query.pageSize,
    );
  }

  async listForAdmin(query: AdminReservationListQuery): Promise<Paginated<ReservationSummary>> {
    return this.listSummaries(
      { status: query.status, kind: query.kind, code: query.code, from: query.from, to: query.to },
      query.page,
      query.pageSize,
    );
  }

  async findAccessible(viewer: AuthenticatedUser, code: string, manager?: EntityManager): Promise<Reservation> {
    const reservation = await this.reservationsRepository.findByCode(code.toUpperCase(), manager);
    if (!reservation) throw reservationNotFound();
    if (reservation.userId === viewer.id || viewer.roles.includes('admin')) return reservation;
    const partner = await this.reservationsRepository.findPartnerByUser(viewer.id);
    if (partner && partner.status === 'approved' && listingOf(reservation).partnerId === partner.id) return reservation;
    throw reservationNotFound();
  }

  async findOwned(userId: string, code: string, manager: EntityManager): Promise<Reservation> {
    const reservation = await this.reservationsRepository.findByCode(code.toUpperCase(), manager);
    if (!reservation || reservation.userId !== userId) throw reservationNotFound();
    return reservation;
  }

  async detail(viewer: AuthenticatedUser, code: string): Promise<ReservationDetail> {
    const reservation = await this.findAccessible(viewer, code);
    return this.buildDetail(reservation, viewer.id);
  }

  async buildDetail(reservation: Reservation, viewerId: string): Promise<ReservationDetail> {
    const [payments, receipt, review, paidCents, coverImage] = await Promise.all([
      this.reservationsRepository.findPayments(reservation.id),
      this.reservationsRepository.findReceipt(reservation.id),
      this.reservationsRepository.findReview(reservation.id),
      this.reservationsRepository.paidCents(reservation.id),
      this.reservationsRepository.coverImage(reservation.kind as ReservationKind, listingOf(reservation).id),
    ]);
    return toDetail({
      reservation,
      coverImage,
      payments,
      receipt,
      review,
      paidCents,
      isOwner: reservation.userId === viewerId,
      now: new Date(),
    });
  }

  async cancellationPreview(viewer: AuthenticatedUser, code: string) {
    const detail = await this.detail(viewer, code);
    if (!detail.cancellationPreview) throw invalidState('Esta reserva não pode mais ser cancelada.');
    return detail.cancellationPreview;
  }

  async cancel(user: AuthenticatedUser, code: string, input: CancelReservationInput): Promise<ReservationDetail> {
    await this.reservationsRepository.transaction(async (manager) => {
      const reservation = await this.findOwned(user.id, code, manager);
      const now = new Date();
      this.assertCancellable(reservation, now);
      const wasConfirmed = reservation.status === 'confirmed';
      const paidCents = await this.reservationsRepository.paidCents(reservation.id, manager);
      const decision = refundDecision(
        reservation.cancellationPolicy as CancellationPolicy,
        paidCents,
        reservationStart(reservation),
        now,
      );
      await this.cancelInTransaction(reservation, { reason: input.reason, refundCents: decision.refundCents }, manager);
      await this.notificationsService.notify(
        reservation.userId,
        {
          type: 'reservation_cancelled',
          title: 'Reserva cancelada',
          body:
            decision.refundCents > 0
              ? `A reserva ${reservation.code} foi cancelada. O reembolso simulado de ${formatCents(decision.refundCents)} foi registrado.`
              : `A reserva ${reservation.code} foi cancelada. ${decision.explanation}`,
          link: `/conta/reservas/${reservation.code}`,
        },
        manager,
      );
      const partnerUserId = listingOf(reservation).partnerUserId;
      if (wasConfirmed && partnerUserId) {
        await this.notificationsService.notify(
          partnerUserId,
          {
            type: 'reservation_cancelled',
            title: 'Reserva cancelada pelo viajante',
            body: `O viajante cancelou a reserva ${reservation.code} em ${listingOf(reservation).name}. As datas voltaram a ficar livres.`,
            link: '/parceiro/reservas',
          },
          manager,
        );
      }
    });
    return this.detail(user, code);
  }

  async change(user: AuthenticatedUser, code: string, input: ChangeReservationInput): Promise<ReservationDetail> {
    await this.reservationsRepository.transaction(async (manager) => {
      const reservation = await this.findOwned(user.id, code, manager);
      const now = new Date();
      if (reservation.status !== 'pending_payment' && reservation.status !== 'confirmed') {
        throw invalidState('Só é possível alterar reservas aguardando pagamento ou confirmadas.');
      }
      if (isExpired(reservation, now)) {
        throw new DomainException('RESERVATION_EXPIRED', 'O prazo de pagamento desta reserva terminou.', HttpStatus.CONFLICT);
      }
      if (reservationStart(reservation) <= now) throw invalidState('A reserva já começou e não pode ser alterada.');
      if (input.selection.kind !== reservation.kind) {
        throw new DomainException(
          'RESERVATION_INVALID_STATE',
          'A alteração precisa manter o mesmo tipo de reserva.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.releaseInventory(reservation, manager);
      const prepared = await this.prepare(input.selection, manager, now);
      if (prepared.listingId !== listingOf(reservation).id) {
        throw new DomainException(
          'RESERVATION_INVALID_STATE',
          'A alteração precisa ser feita no mesmo anúncio da reserva.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      if (!prepared.available) throw unavailable(prepared.kind);
      await this.reserveInventory(prepared, now, manager);
      let discountCents = 0;
      if (reservation.coupon) {
        const error = couponError(reservation.coupon, user.id, prepared.subtotalCents, now, { alreadyHeld: true });
        if (error) {
          throw new DomainException(
            'COUPON_INVALID',
            `A alteração não mantém as regras do cupom ${reservation.coupon.code}: ${error}`,
            HttpStatus.UNPROCESSABLE_ENTITY,
          );
        }
        discountCents = discountFor(reservation.coupon.discountType, reservation.coupon.discountValue, prepared.subtotalCents);
      }
      const totalCents = prepared.subtotalCents - discountCents;
      const paidCents = await this.reservationsRepository.paidCents(reservation.id, manager);
      const dueCents = totalCents - paidCents;
      const wasPending = reservation.status === 'pending_payment';
      Object.assign(reservation, {
        checkIn: prepared.checkIn,
        checkOut: prepared.checkOut,
        nights: prepared.nights,
        guests: prepared.guests,
        subtotalCents: prepared.subtotalCents,
        discountCents,
        totalCents,
      });
      let refundCents = 0;
      let refundExplanation: string | null = null;
      if (dueCents > 0) {
        reservation.status = 'pending_payment';
        if (!wasPending || !reservation.expiresAt) reservation.expiresAt = minutesFrom(now, PAYMENT_WINDOW_MINUTES);
      } else if (paidCents > 0) {
        reservation.status = 'confirmed';
        reservation.confirmedAt = reservation.confirmedAt ?? now;
        const decision = refundDecision(
          reservation.cancellationPolicy as CancellationPolicy,
          -dueCents,
          reservationStart(reservation),
          now,
        );
        refundCents = decision.refundCents;
        refundExplanation = refundCents < -dueCents ? decision.explanation : null;
      }
      if (refundCents > 0) {
        reservation.refundCents += refundCents;
        await this.recordRefund(reservation, refundCents, now, manager);
      }
      await this.reservationsRepository.saveReservation(
        {
          id: reservation.id,
          checkIn: reservation.checkIn,
          checkOut: reservation.checkOut,
          nights: reservation.nights,
          guests: reservation.guests,
          subtotalCents: reservation.subtotalCents,
          discountCents: reservation.discountCents,
          totalCents: reservation.totalCents,
          status: reservation.status,
          expiresAt: reservation.expiresAt,
          confirmedAt: reservation.confirmedAt,
          refundCents: reservation.refundCents,
        },
        manager,
      );
      await this.reservationsRepository.replaceItems(reservation.id, this.itemsFor(prepared), manager);
      if (reservation.status === 'confirmed') {
        const refreshed = (await this.reservationsRepository.findById(reservation.id, manager)) as Reservation;
        const receipt = await this.reservationsRepository.findReceipt(reservation.id, manager);
        if (receipt) await this.receiptIssuer.issue(refreshed, totalCents, null, manager);
      }
      const body =
        dueCents > 0
          ? `A reserva ${reservation.code} foi alterada. Pague ${formatCents(dueCents)} em até ${PAYMENT_WINDOW_MINUTES} minutos para manter a nova data.`
          : refundCents > 0
            ? `A reserva ${reservation.code} foi alterada e ${formatCents(refundCents)} da diferença foi reembolsado.${refundExplanation ? ` ${refundExplanation}` : ''}`
            : dueCents < 0
              ? `A reserva ${reservation.code} foi alterada. ${refundExplanation ?? 'A diferença não é reembolsável.'}`
              : `A reserva ${reservation.code} foi alterada sem diferença de valor.`;
      await this.notificationsService.notify(
        reservation.userId,
        { type: 'reservation_changed', title: 'Reserva alterada', body, link: `/conta/reservas/${reservation.code}` },
        manager,
      );
    });
    return this.detail(user, code);
  }

  async partnerComplete(user: AuthenticatedUser, code: string): Promise<ReservationDetail> {
    await this.reservationsRepository.transaction(async (manager) => {
      const reservation = await this.findPartnerOwned(user.id, code, manager);
      if (reservation.status !== 'confirmed') throw invalidState('Só reservas confirmadas podem ser concluídas.');
      const now = new Date();
      if (localDate(reservationStart(reservation)) > localDate(now)) {
        throw invalidState('A reserva só pode ser concluída a partir da data de início.');
      }
      await this.completeInTransaction(reservation, now, manager);
    });
    return this.detail(user, code);
  }

  async partnerCancel(user: AuthenticatedUser, code: string, input: CancelReservationInput): Promise<ReservationDetail> {
    await this.reservationsRepository.transaction(async (manager) => {
      const reservation = await this.findPartnerOwned(user.id, code, manager);
      if (reservation.status !== 'pending_payment' && reservation.status !== 'confirmed') {
        throw invalidState('Esta reserva não pode mais ser cancelada.');
      }
      const paidCents = await this.reservationsRepository.paidCents(reservation.id, manager);
      await this.cancelInTransaction(reservation, { reason: input.reason, refundCents: paidCents }, manager);
      await this.notificationsService.notify(
        reservation.userId,
        {
          type: 'reservation_cancelled',
          title: 'Reserva cancelada pelo parceiro',
          body:
            paidCents > 0
              ? `${listingOf(reservation).name} cancelou a reserva ${reservation.code}. O reembolso integral simulado de ${formatCents(paidCents)} foi registrado. Motivo: ${input.reason}`
              : `${listingOf(reservation).name} cancelou a reserva ${reservation.code}. Motivo: ${input.reason}`,
          link: `/conta/reservas/${reservation.code}`,
        },
        manager,
      );
    });
    return this.detail(user, code);
  }

  async expirePending(now: Date = new Date()): Promise<number> {
    const ids = await this.reservationsRepository.findExpiredIds(now);
    let expired = 0;
    for (const id of ids) {
      const done = await this.reservationsRepository.transaction(async (manager) => {
        const reservation = await this.reservationsRepository.findById(id, manager);
        if (!reservation || !isExpired(reservation, now)) return false;
        const paidCents = await this.reservationsRepository.paidCents(reservation.id, manager);
        await this.cancelInTransaction(reservation, { reason: 'Prazo de pagamento expirado', refundCents: paidCents }, manager);
        await this.notificationsService.notify(
          reservation.userId,
          {
            type: 'reservation_expired',
            title: 'Prazo de pagamento expirado',
            body:
              paidCents > 0
                ? `A reserva ${reservation.code} foi cancelada porque a diferença não foi paga a tempo. O valor de ${formatCents(paidCents)} foi reembolsado.`
                : `A reserva ${reservation.code} foi cancelada porque o pagamento não foi concluído em ${PAYMENT_WINDOW_MINUTES} minutos. A vaga foi liberada.`,
            link: `/conta/reservas/${reservation.code}`,
          },
          manager,
        );
        return true;
      });
      if (done) expired += 1;
    }
    return expired;
  }

  async completeFinished(now: Date = new Date()): Promise<number> {
    const ids = await this.reservationsRepository.findCompletableIds(localDate(now), now);
    let completed = 0;
    for (const id of ids) {
      const done = await this.reservationsRepository.transaction(async (manager) => {
        const reservation = await this.reservationsRepository.findById(id, manager);
        if (!reservation || reservation.status !== 'confirmed') return false;
        await this.completeInTransaction(reservation, now, manager);
        return true;
      });
      if (done) completed += 1;
    }
    return completed;
  }

  async completeInTransaction(reservation: Reservation, now: Date, manager: EntityManager): Promise<void> {
    const listing = listingOf(reservation);
    await this.reservationsRepository.saveReservation(
      { id: reservation.id, status: 'completed', completedAt: now },
      manager,
    );
    await this.reservationsRepository.incrementBookingCount(listing.kind, listing.id, manager);
    const paidCents = await this.reservationsRepository.paidCents(reservation.id, manager);
    await this.notificationsService.notify(
      reservation.userId,
      {
        type: 'reservation_completed',
        title: 'Reserva concluída',
        body: `Esperamos que tenha aproveitado ${listing.name}! Conte como foi avaliando a reserva ${reservation.code}.`,
        link: `/conta/reservas/${reservation.code}`,
      },
      manager,
    );
    await this.loyaltyService.earnForReservation(
      {
        userId: reservation.userId,
        reservationId: reservation.id,
        reservationCode: reservation.code,
        paidCents,
        listingName: listing.name,
      },
      manager,
    );
  }

  async cancelInTransaction(reservation: Reservation, options: CancelOptions, manager: EntityManager): Promise<void> {
    const now = new Date();
    await this.releaseInventory(reservation, manager);
    if (options.refundCents > 0) await this.recordRefund(reservation, options.refundCents, now, manager);
    await this.reservationsRepository.saveReservation(
      {
        id: reservation.id,
        status: 'cancelled',
        cancelledAt: now,
        cancellationReason: options.reason,
        refundCents: reservation.refundCents + options.refundCents,
      },
      manager,
    );
    if (reservation.couponId) await this.reservationsRepository.releaseCouponUse(reservation.couponId, manager);
    await this.loyaltyService.reverseForReservation(reservation.id, reservation.code, manager);
  }

  private async recordRefund(reservation: Reservation, amountCents: number, now: Date, manager: EntityManager) {
    const method = (await this.reservationsRepository.lastApprovedMethod(reservation.id, manager)) ?? 'demo_card';
    await this.reservationsRepository.createPayment(
      {
        reservationId: reservation.id,
        type: 'refund',
        method,
        status: 'refunded',
        amountCents,
        reference: paymentReference('REF'),
        cardLastDigits: null,
        failureReason: null,
        processedAt: now,
      },
      manager,
    );
  }

  private assertCancellable(reservation: Reservation, now: Date): void {
    if (reservation.status !== 'pending_payment' && reservation.status !== 'confirmed') {
      throw invalidState('Esta reserva não pode mais ser cancelada.');
    }
    if (reservationStart(reservation) <= now) throw invalidState('A reserva já começou e não pode ser cancelada.');
  }

  private async findPartnerOwned(userId: string, code: string, manager: EntityManager): Promise<Reservation> {
    const partner = await this.reservationsRepository.findPartnerByUser(userId);
    const reservation = await this.reservationsRepository.findByCode(code.toUpperCase(), manager);
    if (!reservation || !partner || partner.status !== 'approved' || listingOf(reservation).partnerId !== partner.id) {
      throw reservationNotFound();
    }
    return reservation;
  }

  private async listSummaries(filter: ReservationFilter, page: number, pageSize: number): Promise<Paginated<ReservationSummary>> {
    const result = await this.reservationsRepository.list(filter, page, pageSize);
    const covers = new Map<string, string | null>();
    for (const reservation of result.data) {
      const listing = listingOf(reservation);
      if (!covers.has(listing.id)) {
        covers.set(listing.id, await this.reservationsRepository.coverImage(listing.kind, listing.id));
      }
    }
    return {
      data: result.data.map((reservation) => toSummary(reservation, covers.get(listingOf(reservation).id) ?? null)),
      meta: result.meta,
    };
  }

  private async prepare(selection: ReservationSelection, manager: EntityManager, now: Date): Promise<PreparedSelection> {
    return selection.kind === 'lodging'
      ? this.prepareLodging(selection, manager, now)
      : this.prepareExperience(selection, manager, now);
  }

  private async prepareLodging(
    selection: Extract<ReservationSelection, { kind: 'lodging' }>,
    manager: EntityManager,
    now: Date,
  ): Promise<PreparedSelection> {
    const unit = await this.reservationsRepository.findUnit(selection.unitId, manager);
    const accommodation = unit?.accommodation;
    if (!unit || !accommodation || !unit.active || accommodation.status !== 'published' || accommodation.deletedAt) {
      throw notFound('Acomodação não encontrada.');
    }
    const nights = nightsBetween(selection.checkIn, selection.checkOut);
    if (nights < 1 || nights > MAX_NIGHTS) {
      throw new DomainException('INVALID_DATE_RANGE', `A estadia precisa ter de 1 a ${MAX_NIGHTS} noites.`, HttpStatus.BAD_REQUEST);
    }
    if (selection.checkIn < localDate(now)) {
      throw new DomainException('INVALID_DATE_RANGE', 'A data de entrada não pode ser anterior a hoje.', HttpStatus.BAD_REQUEST);
    }
    const capacity = unit.capacity * selection.quantity;
    if (selection.guests > capacity) {
      throw new DomainException(
        'CAPACITY_EXCEEDED',
        `${selection.quantity > 1 ? `${selection.quantity} unidades de ${unit.name} comportam` : `${unit.name} comporta`} até ${capacity} hóspedes.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const rows = await this.reservationsRepository.listNights(unit.id, selection.checkIn, selection.checkOut, manager);
    const byDate = new Map(rows.map((row) => [row.date, row]));
    const dates = enumerateNights(selection.checkIn, selection.checkOut);
    const available = dates.every((date) => {
      const row = byDate.get(date);
      return !!row && !row.closed && row.reservedUnits + selection.quantity <= row.totalUnits;
    });
    const nightPrices = dates.map((date) => ({ date, priceCents: byDate.get(date)?.priceCents ?? unit.basePriceCents }));
    const lines = buildLodgingLines(unit.name, nightPrices, selection.quantity);
    return {
      kind: 'lodging',
      listingId: accommodation.id,
      listingName: accommodation.name,
      partnerId: accommodation.partnerId,
      policy: accommodation.cancellationPolicy as CancellationPolicy,
      unit,
      accommodation,
      session: null,
      experience: null,
      checkIn: selection.checkIn,
      checkOut: selection.checkOut,
      nights,
      guests: selection.guests,
      quantity: selection.quantity,
      lines,
      subtotalCents: sumLines(lines),
      available,
    };
  }

  private async prepareExperience(
    selection: Extract<ReservationSelection, { kind: 'experience' }>,
    manager: EntityManager,
    now: Date,
  ): Promise<PreparedSelection> {
    const session = await this.reservationsRepository.findSession(selection.sessionId, manager);
    const experience = session?.experience;
    if (!session || !experience || experience.status !== 'published' || experience.deletedAt) {
      throw notFound('Experiência não encontrada.');
    }
    const startsAt = new Date(session.startsAt);
    if (session.status !== 'open' || startsAt <= now) {
      throw new DomainException('RESERVATION_UNAVAILABLE', 'Esta sessão não está mais disponível.', HttpStatus.CONFLICT);
    }
    const date = localDate(startsAt);
    const priceCents = session.priceCents ?? experience.pricePerPersonCents;
    const line = buildExperienceLine(
      `${experience.name} · ${formatDayMonth(date)} às ${localTime(startsAt)}`,
      priceCents,
      selection.participants,
    );
    return {
      kind: 'experience',
      listingId: experience.id,
      listingName: experience.name,
      partnerId: experience.partnerId,
      policy: experience.cancellationPolicy as CancellationPolicy,
      unit: null,
      accommodation: null,
      session,
      experience,
      checkIn: date,
      checkOut: date,
      nights: null,
      guests: selection.participants,
      quantity: selection.participants,
      lines: [line],
      subtotalCents: line.lineTotalCents,
      available: session.reservedSeats + selection.participants <= session.capacity,
    };
  }

  private async assertNotOwnListing(userId: string, prepared: PreparedSelection, manager: EntityManager): Promise<void> {
    const partner = await this.reservationsRepository.findPartnerByUser(userId, manager);
    if (partner && partner.id === prepared.partnerId) {
      throw new DomainException(
        'OWN_LISTING',
        'Você não pode reservar um anúncio do seu próprio negócio.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  private async evaluateCoupon(code: string, userId: string, subtotalCents: number, manager: EntityManager): Promise<CouponOutcome> {
    const coupon = await this.reservationsRepository.findCouponByCode(code.trim().toUpperCase(), manager);
    const userUses = coupon?.maxUsesPerUser ? await this.reservationsRepository.countUserCouponUses(coupon.id, userId, manager) : 0;
    const error = couponError(coupon, userId, subtotalCents, new Date(), { userUses });
    if (error || !coupon) return { coupon, discountCents: 0, error: error ?? 'Cupom inválido ou inativo.' };
    return { coupon, discountCents: discountFor(coupon.discountType, coupon.discountValue, subtotalCents), error: null };
  }

  private async reserveInventory(prepared: PreparedSelection, now: Date, manager: EntityManager): Promise<void> {
    if (prepared.kind === 'lodging' && prepared.unit) {
      const affected = await this.reservationsRepository.reserveNights(
        prepared.unit.id,
        prepared.checkIn,
        prepared.checkOut,
        prepared.quantity,
        manager,
      );
      if (affected !== prepared.nights) throw unavailable('lodging');
      return;
    }
    if (prepared.session) {
      const affected = await this.reservationsRepository.reserveSeats(prepared.session.id, prepared.quantity, now, manager);
      if (affected !== 1) throw unavailable('experience');
    }
  }

  private async releaseInventory(reservation: Reservation, manager: EntityManager): Promise<void> {
    const units = new Map<string, number>();
    const sessions = new Map<string, number>();
    for (const item of reservation.items ?? []) {
      if (item.unitId) units.set(item.unitId, Math.max(units.get(item.unitId) ?? 0, item.quantity));
      if (item.sessionId) sessions.set(item.sessionId, (sessions.get(item.sessionId) ?? 0) + item.quantity);
    }
    for (const [unitId, quantity] of units) {
      await this.reservationsRepository.releaseNights(
        unitId,
        reservation.checkIn as string,
        reservation.checkOut as string,
        quantity,
        manager,
      );
    }
    for (const [sessionId, quantity] of sessions) {
      await this.reservationsRepository.releaseSeats(sessionId, quantity, manager);
    }
  }

  private itemsFor(prepared: PreparedSelection) {
    return prepared.lines.map((line) => ({
      unitId: prepared.unit?.id ?? null,
      sessionId: prepared.session?.id ?? null,
      label: line.label,
      quantity: line.quantity,
      unitPriceCents: line.unitPriceCents,
      nights: line.nights,
      lineTotalCents: line.lineTotalCents,
    }));
  }

  private async uniqueCode(manager: EntityManager): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const code = `VJ-${randomCode(6, secureRandom)}`;
      if (!(await this.reservationsRepository.codeExists(code, manager))) return code;
    }
    throw new DomainException('CONFLICT', 'Não foi possível gerar o código da reserva. Tente de novo.', HttpStatus.CONFLICT);
  }
}
