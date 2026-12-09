import { randomUUID } from 'node:crypto';
import { Like } from 'typeorm';
import { Notification } from '../src/modules/notifications/entities/notification.entity';
import { PaymentTransaction } from '../src/modules/payments/entities/payment-transaction.entity';
import { Coupon } from '../src/modules/loyalty/entities/coupon.entity';
import { Reservation } from '../src/modules/reservations/entities/reservation.entity';
import {
  approvedCard,
  createPartner,
  createStay,
  declinedCard,
  ensureGeo,
  GeoFixture,
  lodgingSelection,
  PartnerFixture,
} from './reservations-fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Simulated payments (e2e)', () => {
  let ctx: TestApp;
  let geo: GeoFixture;
  let partner: PartnerFixture;
  let tourist: Agent;
  let touristId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    geo = await ensureGeo(ctx);
    partner = await createPartner(ctx, 'pousada-pagamentos@viajar.test', 'lodging');
    touristId = await ctx.createUser('carla@viajar.test', ['tourist']);
    await ctx.createUser('admin-pagamentos@viajar.test', ['tourist', 'admin']);
    tourist = await ctx.login('carla@viajar.test');
  });

  afterAll(async () => {
    await ctx.close();
  });

  const reserve = async (offset: number, nights: number, extra: object = {}) => {
    const stay = await createStay(ctx, geo, partner, { basePriceCents: 15000 });
    const response = await tourist
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, offset, nights), idempotencyKey: randomUUID(), ...extra })
      .expect(201);
    return response.body as { code: string; id: string; totalCents: number };
  };

  it('declines cards ending in 0000, keeps the reservation pending and accepts a retry (RN08/RN09)', async () => {
    const reservation = await reserve(6, 2);
    const declined = await tourist.post(`${API}/reservations/${reservation.code}/pay`).send(declinedCard).expect(422);
    expect(declined.body.error.code).toBe('PAYMENT_DECLINED');

    const pending = await tourist.get(`${API}/reservations/${reservation.code}`).expect(200);
    expect(pending.body).toMatchObject({ status: 'pending_payment', paidCents: 0, amountDueCents: 30000, receipt: null });
    expect(pending.body.payments).toEqual([
      expect.objectContaining({
        type: 'charge',
        status: 'declined',
        amountCents: 30000,
        cardLastDigits: '0000',
        failureReason: 'Recusado pela simulação: cartão de demonstração terminado em 0000.',
      }),
    ]);
    await tourist.get(`${API}/reservations/${reservation.code}/receipt`).expect(404);
    const declinedNotice = await ctx.dataSource.manager
      .getRepository(Notification)
      .findOneBy({ userId: touristId, type: 'payment_declined', body: Like(`%${reservation.code}%`) });
    expect(declinedNotice).not.toBeNull();

    const approved = await tourist.post(`${API}/reservations/${reservation.code}/pay`).send(approvedCard).expect(200);
    expect(approved.body.reservation).toMatchObject({ status: 'confirmed', paidCents: 30000 });
    expect(approved.body.reservation.payments.map((payment: { status: string }) => payment.status)).toEqual([
      'declined',
      'approved',
    ]);
    const receipt = await tourist.get(`${API}/reservations/${reservation.code}/receipt`).expect(200);
    expect(receipt.body.snapshot.payment).toMatchObject({ cardLastDigits: '4242', cardHolder: 'Ana Souza' });
  });

  it('stores only the last digits of the demo card and nothing for pix or boleto', async () => {
    const card = await reserve(8, 1);
    await tourist.post(`${API}/reservations/${card.code}/pay`).send(approvedCard).expect(200);
    const pix = await reserve(9, 1);
    await tourist.post(`${API}/reservations/${pix.code}/pay`).send({ method: 'demo_pix', cardLastDigits: '1234', cardHolder: 'X Y' }).expect(200);
    const rows = await ctx.dataSource.manager.getRepository(PaymentTransaction).find();
    for (const row of rows) expect(row.cardLastDigits === null || /^\d{4}$/.test(row.cardLastDigits)).toBe(true);
    const pixRow = rows.find((row) => row.reservationId === pix.id);
    expect(pixRow).toMatchObject({ method: 'demo_pix', cardLastDigits: null });
  });

  it('validates the payment payload', async () => {
    const reservation = await reserve(10, 1);
    const missing = await tourist.post(`${API}/reservations/${reservation.code}/pay`).send({ method: 'demo_card' }).expect(400);
    expect(missing.body.error.code).toBe('VALIDATION_FAILED');
    await tourist.post(`${API}/reservations/${reservation.code}/pay`).send({ method: 'bitcoin' }).expect(400);
  });

  it('refuses payment after the 15-minute window', async () => {
    const reservation = await reserve(11, 1);
    await ctx.dataSource.manager
      .getRepository(Reservation)
      .update({ id: reservation.id }, { expiresAt: new Date(Date.now() - 60_000) });
    const response = await tourist.post(`${API}/reservations/${reservation.code}/pay`).send(approvedCard).expect(409);
    expect(response.body.error.code).toBe('RESERVATION_EXPIRED');
  });

  it('applies the coupon, counts its use once and numbers receipts sequentially', async () => {
    await ctx.dataSource.manager.getRepository(Coupon).save({
      code: 'PARANA20',
      description: 'R$ 20 de desconto',
      discountType: 'fixed',
      discountValue: 2000,
      minTotalCents: 0,
      maxUses: 10,
    });
    const reservation = await reserve(12, 1, { couponCode: 'PARANA20' });
    expect(reservation.totalCents).toBe(13000);
    const paid = await tourist.post(`${API}/reservations/${reservation.code}/pay`).send({ method: 'demo_boleto' }).expect(200);
    expect(paid.body.transaction.amountCents).toBe(13000);
    expect(paid.body.reservation).toMatchObject({ couponCode: 'PARANA20', discountCents: 2000 });
    const coupon = await ctx.dataSource.manager.getRepository(Coupon).findOneByOrFail({ code: 'PARANA20' });
    expect(coupon.usedCount).toBe(1);

    const receipt = await tourist.get(`${API}/reservations/${reservation.code}/receipt`).expect(200);
    const sequence = Number(receipt.body.number.slice(-6));
    const next = await reserve(13, 1);
    await tourist.post(`${API}/reservations/${next.code}/pay`).send(approvedCard).expect(200);
    const nextReceipt = await tourist.get(`${API}/reservations/${next.code}/receipt`).expect(200);
    expect(Number(nextReceipt.body.number.slice(-6))).toBe(sequence + 1);
  });

  it('lists my financial history and the admin transaction report', async () => {
    const mine = await tourist.get(`${API}/payments`).query({ status: 'declined' }).expect(200);
    expect(mine.body.data.length).toBeGreaterThanOrEqual(1);
    for (const item of mine.body.data) expect(item.status).toBe('declined');

    const outsider = await ctx.createUser('outsider-pagamentos@viajar.test', ['tourist']);
    expect(outsider).toBeDefined();
    const other = await ctx.login('outsider-pagamentos@viajar.test');
    const empty = await other.get(`${API}/payments`).expect(200);
    expect(empty.body).toMatchObject({ data: [], meta: { total: 0 } });

    await tourist.get(`${API}/admin/transactions`).expect(403);
    const admin = await ctx.login('admin-pagamentos@viajar.test');
    const report = await admin.get(`${API}/admin/transactions`).query({ type: 'charge', status: 'approved' }).expect(200);
    expect(report.body.meta.total).toBeGreaterThanOrEqual(4);
    expect(report.body.data[0]).toMatchObject({ type: 'charge', status: 'approved', customer: { email: 'carla@viajar.test' } });
    const future = await admin.get(`${API}/admin/transactions`).query({ from: '2099-01-01' }).expect(200);
    expect(future.body.meta.total).toBe(0);
  });
});
