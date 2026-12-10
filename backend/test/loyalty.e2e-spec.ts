import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { Coupon } from '../src/modules/loyalty/entities/coupon.entity';
import { LoyaltyAccount } from '../src/modules/loyalty/entities/loyalty-account.entity';
import { LoyaltyService } from '../src/modules/loyalty/loyalty.service';
import { ReservationsService } from '../src/modules/reservations/reservations.service';
import {
  approvedCard,
  createPartner,
  createStay,
  ensureGeo,
  GeoFixture,
  lodgingSelection,
  PartnerFixture,
} from './reservations-fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Loyalty program (e2e)', () => {
  let ctx: TestApp;
  let geo: GeoFixture;
  let partner: PartnerFixture;
  let tourist: Agent;
  let admin: Agent;
  let benefitId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    geo = await ensureGeo(ctx);
    partner = await createPartner(ctx, 'pousada-fidelidade@viajar.test', 'lodging');
    await ctx.createUser('fabio@viajar.test', ['tourist']);
    await ctx.createUser('admin-fidelidade@viajar.test', ['tourist', 'admin']);
    tourist = await ctx.login('fabio@viajar.test');
    admin = await ctx.login('admin-fidelidade@viajar.test');
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('starts at the semente tier with no points', async () => {
    const account = await tourist.get(`${API}/loyalty/account`).expect(200);
    expect(account.body).toEqual({
      balance: 0,
      lifetimePoints: 0,
      tier: 'semente',
      nextTier: 'pinhao',
      pointsToNextTier: 500,
      progressPercent: 0,
      pointsExpireAt: null,
    });
  });

  it('earns points only when the reservation is completed, once (RN14)', async () => {
    const stay = await createStay(ctx, geo, partner, { basePriceCents: 30550, capacity: 4 });
    const created = await tourist
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, 1, 2), idempotencyKey: randomUUID() })
      .expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    const beforeCompletion = await tourist.get(`${API}/loyalty/account`).expect(200);
    expect(beforeCompletion.body.balance).toBe(0);

    const service = ctx.app.get(ReservationsService);
    await service.completeFinished(new Date(Date.now() + 5 * 86_400_000));
    await service.completeFinished(new Date(Date.now() + 6 * 86_400_000));

    const account = await tourist.get(`${API}/loyalty/account`).expect(200);
    expect(account.body).toMatchObject({ balance: 61, lifetimePoints: 61, tier: 'semente', pointsToNextTier: 439 });
    const expiresIn = new Date(account.body.pointsExpireAt).getTime() - Date.now();
    expect(expiresIn).toBeGreaterThan(360 * 86_400_000);
    expect(expiresIn).toBeLessThan(367 * 86_400_000);
    const history = await tourist.get(`${API}/loyalty/transactions`).expect(200);
    expect(history.body.data).toEqual([
      expect.objectContaining({ type: 'earn', points: 61, reservationCode: created.body.code }),
    ]);

    const review = await tourist
      .post(`${API}/reviews`)
      .send({ reservationCode: created.body.code, rating: 5, comment: 'Estadia tranquila e vista linda da serra.' })
      .expect(201);
    expect(review.body.rating).toBe(5);
  });

  it('lets admins manage benefits and coupons with audit trail', async () => {
    await tourist.post(`${API}/admin/benefits`).send({}).expect(403);
    const invalid = await admin
      .post(`${API}/admin/benefits`)
      .send({ name: 'Desconto', description: 'Desconto grande', costPoints: 10, discountType: 'percent', discountValue: 150 })
      .expect(400);
    expect(invalid.body.error.code).toBe('VALIDATION_FAILED');

    const benefit = await admin
      .post(`${API}/admin/benefits`)
      .send({ name: 'R$ 30 na próxima estadia', description: 'Cupom de R$ 30 para hospedagens', costPoints: 50, discountType: 'fixed', discountValue: 3000 })
      .expect(201);
    benefitId = benefit.body.id;
    await admin
      .post(`${API}/admin/benefits`)
      .send({ name: 'R$ 30 na próxima estadia', description: 'Duplicado', costPoints: 50, discountType: 'fixed', discountValue: 3000 })
      .expect(409);
    const expensive = await admin
      .post(`${API}/admin/benefits`)
      .send({ name: 'Diária grátis', description: 'Uma diária por conta da casa', costPoints: 5000, discountType: 'percent', discountValue: 100 })
      .expect(201);
    const updated = await admin.patch(`${API}/admin/benefits/${expensive.body.id}`).send({ costPoints: 4000 }).expect(200);
    expect(updated.body.costPoints).toBe(4000);

    const coupon = await admin
      .post(`${API}/admin/coupons`)
      .send({ code: 'inverno15', description: 'Inverno na serra', discountType: 'percent', discountValue: 15 })
      .expect(201);
    expect(coupon.body).toMatchObject({ code: 'INVERNO15', usedCount: 0, active: true, userId: null });
    await admin.post(`${API}/admin/coupons`).send({ code: 'INVERNO15', description: 'Repetido', discountType: 'fixed', discountValue: 100 }).expect(409);
    const deactivated = await admin.delete(`${API}/admin/coupons/${coupon.body.id}`).expect(200);
    expect(deactivated.body.active).toBe(false);
    const coupons = await admin.get(`${API}/admin/coupons`).query({ code: 'INVERNO' }).expect(200);
    expect(coupons.body.data).toHaveLength(1);

    const actions = (await ctx.dataSource.manager.getRepository(AuditLog).find()).map((log) => log.action);
    expect(actions).toEqual(expect.arrayContaining(['benefit.create', 'benefit.update', 'coupon.create', 'coupon.deactivate']));

    const benefits = await tourist.get(`${API}/loyalty/benefits`).expect(200);
    expect(benefits.body.map((item: { id: string }) => item.id)).toEqual([benefitId, expensive.body.id]);
  });

  it('serves the benefit catalog without a session but keeps redemption authenticated', async () => {
    const anonymous = await request(ctx.app.getHttpServer()).get(`${API}/loyalty/benefits`).expect(200);
    expect(anonymous.body.map((item: { id: string }) => item.id)).toContain(benefitId);
    const redeem = await request(ctx.app.getHttpServer()).post(`${API}/loyalty/benefits/${benefitId}/redeem`).expect(401);
    expect(redeem.body.error.code).toBe('UNAUTHENTICATED');
    await request(ctx.app.getHttpServer()).get(`${API}/loyalty/account`).expect(401);
  });

  it('redeems a benefit into a personal coupon and blocks when points are insufficient', async () => {
    const redeemed = await tourist.post(`${API}/loyalty/benefits/${benefitId}/redeem`).expect(201);
    expect(redeemed.body.coupon.code).toMatch(/^VJ-BEN-[A-Z0-9]{4}$/);
    expect(redeemed.body.coupon).toMatchObject({ discountType: 'fixed', discountValue: 3000, maxUses: 1 });
    expect(new Date(redeemed.body.coupon.validUntil).getTime() - Date.now()).toBeGreaterThan(89 * 86_400_000);
    expect(redeemed.body.account).toMatchObject({ balance: 11, lifetimePoints: 61 });
    expect(redeemed.body.transaction).toMatchObject({ type: 'redeem', points: 50, benefitName: 'R$ 30 na próxima estadia' });

    const poor = await tourist.post(`${API}/loyalty/benefits/${benefitId}/redeem`).expect(422);
    expect(poor.body.error.code).toBe('INSUFFICIENT_POINTS');

    const stay = await createStay(ctx, geo, partner, { basePriceCents: 20000 });
    const quote = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 1), couponCode: redeemed.body.coupon.code })
      .expect(200);
    expect(quote.body).toMatchObject({ couponApplied: redeemed.body.coupon.code, discountCents: 3000, totalCents: 17000 });

    await ctx.createUser('gabi@viajar.test', ['tourist']);
    const other = await ctx.login('gabi@viajar.test');
    const foreign = await other
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 1), couponCode: redeemed.body.coupon.code })
      .expect(200);
    expect(foreign.body.couponError).toBe('Este cupom não está disponível para a sua conta.');

    const created = await tourist
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, 3, 1), couponCode: redeemed.body.coupon.code, idempotencyKey: randomUUID() })
      .expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send({ method: 'demo_pix' }).expect(200);
    const used = await ctx.dataSource.manager.getRepository(Coupon).findOneByOrFail({ code: redeemed.body.coupon.code });
    expect(used.usedCount).toBe(1);
    const again = await tourist
      .post(`${API}/reservations/quote`)
      .send({ selection: lodgingSelection(stay.unitId, 4, 1), couponCode: redeemed.body.coupon.code })
      .expect(200);
    expect(again.body.couponError).toBe('Este cupom já atingiu o limite de usos.');

    const mine = await tourist.get(`${API}/loyalty/coupons`).expect(200);
    expect(mine.body.map((item: { code: string }) => item.code)).toContain(redeemed.body.coupon.code);
  });

  it('limits a coupon per person, frees the use on cancellation and locks the code after the first use', async () => {
    const coupon = await admin
      .post(`${API}/admin/coupons`)
      .send({ code: 'UMAVEZ', description: 'Uma vez por pessoa', discountType: 'fixed', discountValue: 1000, maxUsesPerUser: 1 })
      .expect(201);
    expect(coupon.body).toMatchObject({ maxUsesPerUser: 1, maxUses: null });
    const book = async (offset: number) => {
      const stay = await createStay(ctx, geo, partner, { basePriceCents: 20000 });
      return tourist
        .post(`${API}/reservations`)
        .send({ selection: lodgingSelection(stay.unitId, offset, 1), idempotencyKey: randomUUID(), couponCode: 'UMAVEZ' });
    };
    const first = await book(20);
    expect(first.status).toBe(201);
    const second = await book(22);
    expect(second.status).toBe(422);
    expect(second.body.error).toMatchObject({ code: 'COUPON_INVALID', message: 'Você já usou este cupom. Ele vale uma vez por pessoa.' });

    const renamed = await admin.patch(`${API}/admin/coupons/${coupon.body.id}`).send({ code: 'OUTRONOME' }).expect(400);
    expect(renamed.body.error.message).toBe('O código não pode mudar depois que o cupom já foi usado. Desative este e crie outro.');
    await admin.patch(`${API}/admin/coupons/${coupon.body.id}`).send({ description: 'Texto novo' }).expect(200);

    await tourist.post(`${API}/reservations/${first.body.code}/cancel`).send({ reason: 'Mudança de planos' }).expect(200);
    const third = await book(24);
    expect(third.status).toBe(201);
  });

  it('reports coupon results for admins with uses, discount and net revenue', async () => {
    await tourist.get(`${API}/admin/coupons/analytics`).expect(403);
    const stay = await createStay(ctx, geo, partner, { basePriceCents: 25000 });
    await admin
      .post(`${API}/admin/coupons`)
      .send({ code: 'ANALISE10', description: 'Dez por cento', discountType: 'percent', discountValue: 10 })
      .expect(201);
    const created = await tourist
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, 30, 2), idempotencyKey: randomUUID(), couponCode: 'ANALISE10' })
      .expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    await tourist
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, 33, 1), idempotencyKey: randomUUID(), couponCode: 'ANALISE10' })
      .expect(201);

    const report = await admin.get(`${API}/admin/coupons/analytics`).expect(200);
    const row = report.body.rows.find((entry: { code: string }) => entry.code === 'ANALISE10');
    expect(row).toMatchObject({
      reservations: 2,
      paidReservations: 1,
      cancelledReservations: 0,
      discountCents: 5000,
      grossCents: 45000,
      refundedCents: 0,
      netCents: 45000,
      conversionPercent: 50,
      personal: false,
    });
    expect(report.body.totals.discountCents).toBeGreaterThanOrEqual(5000);
    const empty = await admin.get(`${API}/admin/coupons/analytics`).query({ from: '2099-01-01', to: '2099-01-31' }).expect(200);
    expect(empty.body.rows.find((entry: { code: string }) => entry.code === 'ANALISE10')).toMatchObject({ reservations: 0 });
    await admin.get(`${API}/admin/coupons/analytics`).query({ from: '2099-02-01', to: '2099-01-01' }).expect(400);
  });

  it('expires the balance after twelve months without activity and keeps the tier', async () => {
    const before = await tourist.get(`${API}/loyalty/account`).expect(200);
    expect(before.body.balance).toBeGreaterThan(0);
    const repository = ctx.dataSource.manager.getRepository(LoyaltyAccount);
    const account = await repository.findOneByOrFail({ balance: before.body.balance, lifetimePoints: before.body.lifetimePoints });
    await repository.update({ userId: account.userId }, { pointsExpireAt: new Date(Date.now() - 60_000) });

    const service = ctx.app.get(LoyaltyService);
    expect(await service.expireStalePoints()).toBe(1);
    expect(await service.expireStalePoints()).toBe(0);

    const after = await tourist.get(`${API}/loyalty/account`).expect(200);
    expect(after.body).toMatchObject({ balance: 0, lifetimePoints: before.body.lifetimePoints, tier: before.body.tier, pointsExpireAt: null });
    const history = await tourist.get(`${API}/loyalty/transactions`).query({ type: 'expire' }).expect(200);
    expect(history.body.data).toEqual([expect.objectContaining({ type: 'expire', points: before.body.balance })]);
  });
});
