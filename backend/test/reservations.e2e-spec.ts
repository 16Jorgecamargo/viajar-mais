import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { Like } from 'typeorm';
import { ExperienceSession } from '../src/modules/experiences/entities/experience-session.entity';
import { AccommodationUnit } from '../src/modules/lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../src/modules/lodging/entities/accommodation.entity';
import { Notification } from '../src/modules/notifications/entities/notification.entity';
import { PaymentTransaction } from '../src/modules/payments/entities/payment-transaction.entity';
import { Reservation } from '../src/modules/reservations/entities/reservation.entity';
import { ReservationsService } from '../src/modules/reservations/reservations.service';
import {
  approvedCard,
  createExperience,
  createPartner,
  createStay,
  dayFromToday,
  ensureGeo,
  GeoFixture,
  lodgingSelection,
  PartnerFixture,
  reservedUnits,
} from './reservations-fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Reservations (e2e)', () => {
  let ctx: TestApp;
  let geo: GeoFixture;
  let lodgingPartner: PartnerFixture;
  let otherPartner: PartnerFixture;
  let experiencePartner: PartnerFixture;
  let tourist: Agent;
  let stranger: Agent;

  beforeAll(async () => {
    ctx = await createTestApp();
    geo = await ensureGeo(ctx);
    lodgingPartner = await createPartner(ctx, 'pousada@viajar.test', 'lodging');
    otherPartner = await createPartner(ctx, 'outra-pousada@viajar.test', 'lodging');
    experiencePartner = await createPartner(ctx, 'guia@viajar.test', 'experience');
    await ctx.createUser('ana@viajar.test', ['tourist']);
    await ctx.createUser('bruno@viajar.test', ['tourist']);
    await ctx.createUser('admin@viajar.test', ['tourist', 'admin']);
    tourist = await ctx.login('ana@viajar.test');
    stranger = await ctx.login('bruno@viajar.test');
  });

  afterAll(async () => {
    await ctx.close();
  });

  const createReservation = (agent: Agent, selection: object, extra: object = {}) =>
    agent.post(`${API}/reservations`).send({ selection, idempotencyKey: randomUUID(), ...extra });

  it('requires a session to quote or reserve (RN01)', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const anonymous = request(ctx.app.getHttpServer());
    const quote = await anonymous
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 2) })
      .expect(401);
    expect(quote.body.error.code).toBe('UNAUTHENTICATED');
    await anonymous
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 2), idempotencyKey: randomUUID() })
      .expect(401);
  });

  it('quotes a stay with nightly prices, validates dates, capacity and coupons', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { basePriceCents: 20000, capacity: 2 });
    await ctx.dataSource.manager
      .getRepository('Availability')
      .update({ unitId: stay.unitId, date: dayFromToday(4) }, { priceCents: 35000 });
    const quote = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 3) })
      .expect(200);
    expect(quote.body).toMatchObject({
      kind: 'lodging',
      available: true,
      nights: 3,
      subtotalCents: 75000,
      discountCents: 0,
      totalCents: 75000,
      cancellationPolicy: 'moderate',
      couponApplied: null,
      couponError: null,
    });
    expect(quote.body.lines).toEqual([
      { label: 'Duplo · 2 noites', quantity: 2, unitPriceCents: 20000, totalCents: 40000 },
      { label: 'Duplo · 1 noite', quantity: 1, unitPriceCents: 35000, totalCents: 35000 },
    ]);

    const past = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, -1, 2) })
      .expect(400);
    expect(past.body.error.code).toBe('INVALID_DATE_RANGE');

    const tooLong = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 1, 31) })
      .expect(400);
    expect(tooLong.body.error.code).toBe('INVALID_DATE_RANGE');

    const crowded = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 2, 3) })
      .expect(422);
    expect(crowded.body.error.code).toBe('CAPACITY_EXCEEDED');

    const twoRooms = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 2, 3, 2) })
      .expect(200);
    expect(twoRooms.body.subtotalCents).toBe(110000);

    const invalidCoupon = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 2), couponCode: 'NAOEXISTE' })
      .expect(200);
    expect(invalidCoupon.body).toMatchObject({ couponError: 'Cupom inválido ou inativo.', discountCents: 0 });

    await ctx.dataSource.manager.getRepository('Coupon').save({
      code: 'SERRA10',
      description: 'Dez por cento na serra',
      discountType: 'percent',
      discountValue: 10,
      minTotalCents: 30000,
    });
    const discounted = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 2), couponCode: 'serra10' })
      .expect(200);
    expect(discounted.body).toMatchObject({ couponApplied: 'SERRA10', discountCents: 5500, totalCents: 49500 });

    const belowMinimum = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 1), couponCode: 'SERRA10' })
      .expect(200);
    expect(belowMinimum.body.couponError).toBe('Este cupom vale para compras a partir de R$ 300,00.');

    const rejected = await createReservation(tourist, lodgingSelection(stay.unitId, 3, 1), { couponCode: 'SERRA10' }).expect(422);
    expect(rejected.body.error.code).toBe('COUPON_INVALID');
  });

  it('runs Fluxo 2: quote, create, pay, receipt and notifications', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { basePriceCents: 25000 });
    const selection = lodgingSelection(stay.unitId, 7, 2);
    await tourist.post(`${API}/reservations/quote`).send({ selection }).expect(200);

    const created = await createReservation(tourist, selection).expect(201);
    expect(created.body).toMatchObject({
      status: 'pending_payment',
      kind: 'lodging',
      totalCents: 50000,
      amountDueCents: 50000,
      paidCents: 0,
      cancellationPolicy: 'moderate',
      actions: { canPay: true, canCancel: true, canChange: true, canReview: false },
    });
    expect(created.body.code).toMatch(/^VJ-[A-Z0-9]{6}$/);
    expect(created.body.items).toEqual([
      expect.objectContaining({ label: 'Duplo · 2 noites', quantity: 1, nights: 2, unitPriceCents: 25000, lineTotalCents: 50000 }),
    ]);
    expect(new Date(created.body.expiresAt).getTime() - Date.now()).toBeGreaterThan(14 * 60_000);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(7))).toBe(1);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(8))).toBe(1);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(9))).toBe(0);

    const paid = await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    expect(paid.body.transaction).toMatchObject({
      type: 'charge',
      method: 'demo_card',
      status: 'approved',
      amountCents: 50000,
      cardLastDigits: '4242',
      failureReason: null,
    });
    expect(paid.body.reservation).toMatchObject({ status: 'confirmed', paidCents: 50000, amountDueCents: 0 });
    expect(paid.body.reservation.confirmedAt).not.toBeNull();

    const receipt = await tourist.get(`${API}/reservations/${created.body.code}/receipt`).expect(200);
    expect(receipt.body.number).toMatch(/^VJR-\d{4}-\d{6}$/);
    expect(receipt.body.snapshot).toMatchObject({
      reservationCode: created.body.code,
      disclaimer: 'Este comprovante registra a reserva na plataforma Viajar+ e não é nota fiscal nem comprovante bancário.',
      payer: { name: 'Pessoa de Teste', email: 'ana@viajar.test' },
      partner: { tradeName: 'Parceiro pousada' },
      amounts: { totalCents: 50000, paidCents: 50000 },
      payment: { method: 'demo_card', cardHolder: 'Ana Souza', cardLastDigits: '4242' },
      cancellationPolicy: { code: 'moderate' },
    });
    expect(JSON.stringify(receipt.body.snapshot)).not.toMatch(/\d{12,}/);

    const notifications = await tourist.get(`${API}/notifications`).expect(200);
    const types = notifications.body.data.map((item: { type: string }) => item.type);
    expect(types).toEqual(expect.arrayContaining(['reservation_created', 'reservation_confirmed']));

    const partnerAgent = await ctx.login(lodgingPartner.email);
    const partnerNotifications = await partnerAgent.get(`${API}/notifications`).expect(200);
    expect(partnerNotifications.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'reservation_confirmed', title: 'Nova reserva confirmada', link: '/parceiro/reservas' }),
      ]),
    );

    const payments = await tourist.get(`${API}/payments`).expect(200);
    expect(payments.body.data[0]).toMatchObject({ reservationCode: created.body.code, status: 'approved', amountCents: 50000 });

    const again = await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(409);
    expect(again.body.error.code).toBe('RESERVATION_INVALID_STATE');

    const list = await tourist.get(`${API}/reservations`).query({ status: 'confirmed' }).expect(200);
    expect(list.body.data.map((item: { code: string }) => item.code)).toContain(created.body.code);
  });

  it('returns the same reservation for a repeated idempotency key', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const idempotencyKey = randomUUID();
    const selection = lodgingSelection(stay.unitId, 5, 1);
    const first = await tourist.post(`${API}/reservations`).send({ selection, idempotencyKey }).expect(201);
    const second = await tourist.post(`${API}/reservations`).send({ selection, idempotencyKey }).expect(200);
    expect(second.body.code).toBe(first.body.code);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(5))).toBe(1);
    const count = await ctx.dataSource.manager.getRepository(Reservation).countBy({ idempotencyKey });
    expect(count).toBe(1);
  });

  it('never oversells: 20 parallel reservations for 3 units give exactly 3 successes', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { quantity: 3 });
    const agents: Agent[] = [];
    for (let index = 0; index < 20; index += 1) {
      const email = `concorrente${index}@viajar.test`;
      await ctx.createUser(email, ['tourist']);
      agents.push(await ctx.login(email));
    }
    const selection = lodgingSelection(stay.unitId, 12, 1);
    const responses = await Promise.all(agents.map((agent) => createReservation(agent, selection)));
    const created = responses.filter((response) => response.status === 201);
    const conflicts = responses.filter((response) => response.status === 409);
    expect(created).toHaveLength(3);
    expect(conflicts).toHaveLength(17);
    for (const conflict of conflicts) expect(conflict.body.error.code).toBe('RESERVATION_UNAVAILABLE');
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(12))).toBe(3);
    const stored = await ctx.dataSource.manager
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .where('reservation.accommodationId = :id', { id: stay.accommodationId })
      .getCount();
    expect(stored).toBe(3);
  });

  it('reserves experience seats by session and blocks when seats run out', async () => {
    const experience = await createExperience(ctx, geo, experiencePartner, { capacity: 4, priceCents: 9000 });
    const selection = { kind: 'experience', sessionId: experience.sessionId, participants: 3 };
    const quote = await tourist.post(`${API}/reservations/quote`).send({ selection }).expect(200);
    expect(quote.body).toMatchObject({ kind: 'experience', available: true, nights: null, subtotalCents: 27000 });

    const created = await createReservation(tourist, selection).expect(201);
    expect(created.body).toMatchObject({ kind: 'experience', guests: 3, totalCents: 27000, cancellationPolicy: 'flexible' });
    const session = await ctx.dataSource.manager.getRepository(ExperienceSession).findOneByOrFail({ id: experience.sessionId });
    expect(session.reservedSeats).toBe(3);

    const full = await createReservation(stranger, { ...selection, participants: 2 }).expect(409);
    expect(full.body.error.code).toBe('RESERVATION_UNAVAILABLE');
    const fullQuote = await stranger
      .post(`${API}/reservations/quote`)
      .send({ selection: { ...selection, participants: 2 } })
      .expect(200);
    expect(fullQuote.body.available).toBe(false);

    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send({ method: 'demo_pix' }).expect(200);
  });

  it('expiration job releases inventory of unpaid reservations', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { quantity: 1 });
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 6, 2)).expect(201);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(6))).toBe(1);
    const blocked = await createReservation(stranger, lodgingSelection(stay.unitId, 6, 1)).expect(409);
    expect(blocked.body.error.code).toBe('RESERVATION_UNAVAILABLE');

    const service = ctx.app.get(ReservationsService);
    expect(await service.expirePending(new Date())).toBe(0);
    const expired = await service.expirePending(new Date(Date.now() + 16 * 60_000));
    expect(expired).toBeGreaterThanOrEqual(1);

    const detail = await tourist.get(`${API}/reservations/${created.body.code}`).expect(200);
    expect(detail.body).toMatchObject({
      status: 'cancelled',
      cancellationReason: 'Prazo de pagamento expirado',
      refundCents: 0,
      actions: { canPay: false, canCancel: false },
    });
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(6))).toBe(0);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(7))).toBe(0);
    const expiredNotice = await ctx.dataSource.manager
      .getRepository(Notification)
      .findOneBy({ userId: detail.body.customer.id, type: 'reservation_expired', body: Like(`%${created.body.code}%`) });
    expect(expiredNotice?.body).toContain(created.body.code);

    await createReservation(stranger, lodgingSelection(stay.unitId, 6, 1)).expect(201);
  });

  describe('cancellation refunds follow the policy snapshot (RN10)', () => {
    const cases = [
      { policy: 'flexible', offset: 3, refund: 40000, percent: 100 },
      { policy: 'moderate', offset: 7, refund: 40000, percent: 100 },
      { policy: 'moderate', offset: 2, refund: 20000, percent: 50 },
      { policy: 'strict', offset: 10, refund: 20000, percent: 50 },
      { policy: 'strict', offset: 3, refund: 0, percent: 0 },
    ] as const;

    it.each(cases)('$policy policy cancelled $offset days before refunds $percent%', async ({ policy, offset, refund, percent }) => {
      const stay = await createStay(ctx, geo, lodgingPartner, { policy, basePriceCents: 20000 });
      const created = await createReservation(tourist, lodgingSelection(stay.unitId, offset, 2)).expect(201);
      await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);

      await ctx.dataSource.manager.getRepository(Accommodation).update({ id: stay.accommodationId }, { cancellationPolicy: 'flexible' });

      const preview = await tourist.get(`${API}/reservations/${created.body.code}/cancellation-preview`).expect(200);
      expect(preview.body).toMatchObject({ policy, paidCents: 40000, refundCents: refund, refundPercent: percent });

      const cancelled = await tourist
        .post(`${API}/reservations/${created.body.code}/cancel`)
        .send({ reason: 'Mudança de planos' })
        .expect(200);
      expect(cancelled.body).toMatchObject({ status: 'cancelled', refundCents: refund, cancellationReason: 'Mudança de planos' });
      const refunds = cancelled.body.payments.filter((payment: { type: string }) => payment.type === 'refund');
      if (refund > 0) {
        expect(refunds).toEqual([expect.objectContaining({ status: 'refunded', amountCents: refund, method: 'demo_card' })]);
      } else {
        expect(refunds).toHaveLength(0);
      }
      expect(await reservedUnits(ctx, stay.unitId, dayFromToday(offset))).toBe(0);

      const twice = await tourist
        .post(`${API}/reservations/${created.body.code}/cancel`)
        .send({ reason: 'De novo' })
        .expect(409);
      expect(twice.body.error.code).toBe('RESERVATION_INVALID_STATE');
    });

    it('cancelling an unpaid reservation releases stock without refund', async () => {
      const stay = await createStay(ctx, geo, lodgingPartner, { policy: 'flexible' });
      const created = await createReservation(tourist, lodgingSelection(stay.unitId, 4, 1)).expect(201);
      const cancelled = await tourist
        .post(`${API}/reservations/${created.body.code}/cancel`)
        .send({ reason: 'Desisti da viagem' })
        .expect(200);
      expect(cancelled.body).toMatchObject({ status: 'cancelled', refundCents: 0, payments: [] });
      expect(await reservedUnits(ctx, stay.unitId, dayFromToday(4))).toBe(0);
      const partnerAgent = await ctx.login(lodgingPartner.email);
      const partnerNotifications = await partnerAgent.get(`${API}/notifications`).expect(200);
      expect(JSON.stringify(partnerNotifications.body.data)).not.toContain(created.body.code);
    });

    it('cancelling a confirmed reservation tells the partner', async () => {
      const stay = await createStay(ctx, geo, lodgingPartner, { policy: 'flexible' });
      const created = await createReservation(tourist, lodgingSelection(stay.unitId, 12, 1)).expect(201);
      await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
      await tourist.post(`${API}/reservations/${created.body.code}/cancel`).send({ reason: 'Mudança de planos' }).expect(200);
      const partnerAgent = await ctx.login(lodgingPartner.email);
      const partnerNotifications = await partnerAgent.get(`${API}/notifications`).query({ pageSize: 50 }).expect(200);
      const notice = partnerNotifications.body.data.find(
        (item: { title: string; body: string }) => item.title === 'Reserva cancelada pelo viajante' && item.body.includes(created.body.code),
      );
      expect(notice).toMatchObject({ type: 'reservation_cancelled', link: '/parceiro/reservas' });
    });
  });

  it('change re-prices with current tariffs while the confirmed price stays frozen (RN11/RN12)', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { basePriceCents: 20000, quantity: 2 });
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 5, 2)).expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    const firstReceipt = await tourist.get(`${API}/reservations/${created.body.code}/receipt`).expect(200);

    await ctx.dataSource.manager.getRepository(AccommodationUnit).update({ id: stay.unitId }, { basePriceCents: 30000 });

    const frozen = await tourist.get(`${API}/reservations/${created.body.code}`).expect(200);
    expect(frozen.body).toMatchObject({ status: 'confirmed', totalCents: 40000 });
    expect(frozen.body.items[0]).toMatchObject({ unitPriceCents: 20000, lineTotalCents: 40000 });

    const changed = await tourist
      .patch(`${API}/reservations/${created.body.code}/change`)
      .send({ selection: lodgingSelection(stay.unitId, 8, 2) })
      .expect(200);
    expect(changed.body).toMatchObject({
      status: 'pending_payment',
      checkIn: dayFromToday(8),
      checkOut: dayFromToday(10),
      totalCents: 60000,
      paidCents: 40000,
      amountDueCents: 20000,
    });
    expect(changed.body.items[0]).toMatchObject({ unitPriceCents: 30000, lineTotalCents: 60000 });
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(5))).toBe(0);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(6))).toBe(0);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(8))).toBe(1);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(9))).toBe(1);

    const difference = await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    expect(difference.body.transaction.amountCents).toBe(20000);
    expect(difference.body.reservation).toMatchObject({ status: 'confirmed', paidCents: 60000, amountDueCents: 0 });
    const reissued = await tourist.get(`${API}/reservations/${created.body.code}/receipt`).expect(200);
    expect(reissued.body.number).toBe(firstReceipt.body.number);
    expect(reissued.body.snapshot).toMatchObject({ reissued: true, amounts: { totalCents: 60000 } });

    const shorter = await tourist
      .patch(`${API}/reservations/${created.body.code}/change`)
      .send({ selection: lodgingSelection(stay.unitId, 8, 1) })
      .expect(200);
    expect(shorter.body).toMatchObject({ status: 'confirmed', totalCents: 30000, paidCents: 30000, refundCents: 30000 });
    expect(shorter.body.payments.at(-1)).toMatchObject({ type: 'refund', status: 'refunded', amountCents: 30000 });
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(9))).toBe(0);

    const otherStay = await createStay(ctx, geo, lodgingPartner);
    const wrongListing = await tourist
      .patch(`${API}/reservations/${created.body.code}/change`)
      .send({ selection: lodgingSelection(otherStay.unitId, 8, 1) })
      .expect(422);
    expect(wrongListing.body.error.code).toBe('RESERVATION_INVALID_STATE');
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(8))).toBe(1);
  });

  it('change fails atomically when the new dates are unavailable', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { quantity: 1 });
    const mine = await createReservation(tourist, lodgingSelection(stay.unitId, 3, 1)).expect(201);
    await createReservation(stranger, lodgingSelection(stay.unitId, 6, 1)).expect(201);
    const response = await tourist
      .patch(`${API}/reservations/${mine.body.code}/change`)
      .send({ selection: lodgingSelection(stay.unitId, 5, 2) })
      .expect(409);
    expect(response.body.error.code).toBe('RESERVATION_UNAVAILABLE');
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(3))).toBe(1);
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(5))).toBe(0);
    const detail = await tourist.get(`${API}/reservations/${mine.body.code}`).expect(200);
    expect(detail.body.checkIn).toBe(dayFromToday(3));
  });

  it('hides reservations from other tourists and other partners (404)', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const otherStay = await createStay(ctx, geo, otherPartner);
    const mine = await createReservation(tourist, lodgingSelection(stay.unitId, 9, 1)).expect(201);
    const theirs = await createReservation(tourist, lodgingSelection(otherStay.unitId, 9, 1)).expect(201);

    const notFound = await stranger.get(`${API}/reservations/${mine.body.code}`).expect(404);
    expect(notFound.body.error.code).toBe('NOT_FOUND');
    await stranger.get(`${API}/reservations/${mine.body.code}/receipt`).expect(404);
    await stranger.post(`${API}/reservations/${mine.body.code}/pay`).send(approvedCard).expect(404);
    await stranger.post(`${API}/reservations/${mine.body.code}/cancel`).send({ reason: 'Não é minha' }).expect(404);

    const partner = await ctx.login(lodgingPartner.email);
    const partnerView = await partner.get(`${API}/reservations/${mine.body.code}`).expect(200);
    expect(partnerView.body.actions).toEqual({ canPay: false, canCancel: false, canChange: false, canReview: false });
    expect(partnerView.body.customer.email).toBe('ana@viajar.test');
    await partner.get(`${API}/reservations/${theirs.body.code}`).expect(404);

    const partnerList = await partner.get(`${API}/partner/reservations`).query({ pageSize: 50 }).expect(200);
    const codes = partnerList.body.data.map((item: { code: string }) => item.code);
    expect(codes).toContain(mine.body.code);
    expect(codes).not.toContain(theirs.body.code);
    for (const item of partnerList.body.data) expect(item.listing.partnerTradeName).toBe('Parceiro pousada');

    const filtered = await partner
      .get(`${API}/partner/reservations`)
      .query({ listingId: stay.accommodationId, status: 'pending_payment' })
      .expect(200);
    expect(filtered.body.data.map((item: { code: string }) => item.code)).toEqual([mine.body.code]);

    await stranger.get(`${API}/partner/reservations`).expect(403);
    const otherPartnerAgent = await ctx.login(otherPartner.email);
    await otherPartnerAgent.post(`${API}/partner/reservations/${mine.body.code}/cancel`).send({ reason: 'Tentativa' }).expect(404);

    const admin = await ctx.login('admin@viajar.test');
    await admin.get(`${API}/reservations/${mine.body.code}`).expect(200);
    const adminList = await admin.get(`${API}/admin/reservations`).query({ code: mine.body.code }).expect(200);
    expect(adminList.body.data).toHaveLength(1);
    await tourist.get(`${API}/admin/reservations`).expect(403);
  });

  it('partner cancellation refunds the tourist in full', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { policy: 'strict' });
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 2, 1)).expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    const partner = await ctx.login(lodgingPartner.email);
    const cancelled = await partner
      .post(`${API}/partner/reservations/${created.body.code}/cancel`)
      .send({ reason: 'Manutenção no quarto' })
      .expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', refundCents: 20000 });
    const refunds = await ctx.dataSource.manager
      .getRepository(PaymentTransaction)
      .findBy({ reservationId: cancelled.body.id, type: 'refund' });
    expect(refunds.map((refund) => refund.amountCents)).toEqual([20000]);
    const notice = await ctx.dataSource.manager
      .getRepository(Notification)
      .findOneBy({ userId: cancelled.body.customer.id, title: 'Reserva cancelada pelo parceiro' });
    expect(notice).toMatchObject({ type: 'reservation_cancelled' });
    expect(notice?.body).toContain(created.body.code);
  });

  it('partner completes only confirmed reservations that already started', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const future = await createReservation(tourist, lodgingSelection(stay.unitId, 5, 1)).expect(201);
    const partner = await ctx.login(lodgingPartner.email);
    const unpaid = await partner.post(`${API}/partner/reservations/${future.body.code}/complete`).expect(409);
    expect(unpaid.body.error.code).toBe('RESERVATION_INVALID_STATE');
    await tourist.post(`${API}/reservations/${future.body.code}/pay`).send(approvedCard).expect(200);
    const early = await partner.post(`${API}/partner/reservations/${future.body.code}/complete`).expect(409);
    expect(early.body.error.message).toBe('A reserva só pode ser concluída a partir da data de início.');

    const todayStay = await createReservation(tourist, lodgingSelection(stay.unitId, 0, 1)).expect(201);
    await tourist.post(`${API}/reservations/${todayStay.body.code}/pay`).send(approvedCard).expect(200);
    const completed = await partner.post(`${API}/partner/reservations/${todayStay.body.code}/complete`).expect(200);
    expect(completed.body.status).toBe('completed');
    const accommodation = await ctx.dataSource.manager.getRepository(Accommodation).findOneByOrFail({ id: stay.accommodationId });
    expect(accommodation.bookingCount).toBe(1);
  });

  it('completion job closes finished stays', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 1, 1)).expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    const service = ctx.app.get(ReservationsService);
    const before = await service.completeFinished(new Date());
    expect(before).toBe(0);
    const completed = await service.completeFinished(new Date(Date.now() + 4 * 86_400_000));
    expect(completed).toBeGreaterThanOrEqual(1);
    const detail = await tourist.get(`${API}/reservations/${created.body.code}`).expect(200);
    expect(detail.body).toMatchObject({ status: 'completed', actions: { canReview: true, canCancel: false } });
  });
  it('holds a single-use coupon at booking time and gives it back on cancellation', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    await ctx.dataSource.manager.getRepository('Coupon').save({
      code: 'UNICO-TESTE',
      description: 'Cupom de uso único',
      discountType: 'fixed',
      discountValue: 5000,
      minTotalCents: 0,
      maxUses: 1,
    });
    const first = await createReservation(tourist, lodgingSelection(stay.unitId, 4, 1), { couponCode: 'UNICO-TESTE' }).expect(201);
    expect(first.body.discountCents).toBe(5000);
    const second = await createReservation(tourist, lodgingSelection(stay.unitId, 6, 1), { couponCode: 'UNICO-TESTE' }).expect(422);
    expect(second.body.error.code).toBe('COUPON_INVALID');
    await tourist.post(`${API}/reservations/${first.body.code}/cancel`).send({ reason: 'Mudei de ideia' }).expect(200);
    await createReservation(tourist, lodgingSelection(stay.unitId, 6, 1), { couponCode: 'UNICO-TESTE' }).expect(201);
  });

  it('a change must still meet the coupon rules', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { basePriceCents: 20000 });
    await ctx.dataSource.manager.getRepository('Coupon').save({
      code: 'MINIMO-TESTE',
      description: 'Cupom com mínimo',
      discountType: 'percent',
      discountValue: 10,
      minTotalCents: 40000,
    });
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 10, 2), { couponCode: 'MINIMO-TESTE' }).expect(201);
    const below = await tourist
      .patch(`${API}/reservations/${created.body.code}/change`)
      .send({ selection: lodgingSelection(stay.unitId, 10, 1) })
      .expect(422);
    expect(below.body.error.code).toBe('COUPON_INVALID');
    expect(await reservedUnits(ctx, stay.unitId, dayFromToday(11))).toBe(1);
  });

  it('a change keeps the payment deadline of an unpaid reservation', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 12, 1)).expect(201);
    const changed = await tourist
      .patch(`${API}/reservations/${created.body.code}/change`)
      .send({ selection: lodgingSelection(stay.unitId, 13, 1) })
      .expect(200);
    expect(changed.body.expiresAt).toBe(created.body.expiresAt);
  });

  it('shortening a stay follows the cancellation policy for the difference', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner, { policy: 'strict', basePriceCents: 20000 });
    const created = await createReservation(tourist, lodgingSelection(stay.unitId, 3, 3)).expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    const shorter = await tourist
      .patch(`${API}/reservations/${created.body.code}/change`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 1) })
      .expect(200);
    expect(shorter.body).toMatchObject({ status: 'confirmed', totalCents: 20000, refundCents: 0, paidCents: 60000 });
    const refunds = await ctx.dataSource.manager
      .getRepository(PaymentTransaction)
      .count({ where: { type: 'refund', reservation: { code: created.body.code } } });
    expect(refunds).toBe(0);
  });

  it('a partner cannot book their own listing', async () => {
    const stay = await createStay(ctx, geo, lodgingPartner);
    const owner = await ctx.login(lodgingPartner.email);
    const quote = await owner.post(`${API}/reservations/quote`).send({ selection: lodgingSelection(stay.unitId, 3, 1) }).expect(422);
    expect(quote.body.error.code).toBe('OWN_LISTING');
    const booking = await createReservation(owner, lodgingSelection(stay.unitId, 3, 1)).expect(422);
    expect(booking.body.error.code).toBe('OWN_LISTING');
  });
});
