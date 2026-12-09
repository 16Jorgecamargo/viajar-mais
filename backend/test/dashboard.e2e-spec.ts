import request from 'supertest';
import {
  createExperience,
  createPartner,
  createReservation,
  createReview,
  createStay,
  isoDay,
  seedCatalogBase,
} from './dashboard.fixtures';
import { API, createTestApp, TestApp } from './test-app';

describe('Partner dashboard (e2e)', () => {
  let ctx: TestApp;

  beforeAll(async () => {
    ctx = await createTestApp();
    const touristId = await ctx.createUser('pd-turista@viajar.test', ['tourist']);
    const ownerAId = await ctx.createUser('pd-parceiro-a@viajar.test', ['tourist', 'lodging_owner', 'experience_provider']);
    const ownerBId = await ctx.createUser('pd-parceiro-b@viajar.test', ['tourist', 'lodging_owner']);
    const suspendedId = await ctx.createUser('pd-suspenso@viajar.test', ['tourist', 'lodging_owner']);
    const base = await seedCatalogBase(ctx.dataSource);
    const partnerA = await createPartner(ctx.dataSource, ownerAId, 'lodging', 'Parceiro A');
    await createPartner(ctx.dataSource, ownerBId, 'lodging', 'Parceiro B');
    await createPartner(ctx.dataSource, suspendedId, 'lodging', 'Parceiro Suspenso', 'suspended');
    const stay = await createStay(ctx.dataSource, {
      partnerId: partnerA.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Pousada A',
      ratingAvg: 5,
      ratingCount: 1,
      quantity: 1,
      availabilityDays: [
        { offset: 2, reserved: 1 },
        { offset: 3, reserved: 1 },
        { offset: 10, reserved: 0 },
        { offset: 11, reserved: 0 },
      ],
    });
    const experience = await createExperience(ctx.dataSource, {
      partnerId: partnerA.id,
      destinationId: base.destination.id,
      categoryId: base.trailCategory.id,
      name: 'Trilha A',
      sessionOffsetDays: 4,
      capacity: 10,
      reservedSeats: 2,
    });
    const stayReservation = await createReservation(ctx.dataSource, {
      userId: touristId,
      stay,
      status: 'confirmed',
      totalCents: 80000,
      checkInOffset: 2,
      charge: {},
    });
    await createReservation(ctx.dataSource, { userId: touristId, experience, status: 'confirmed', totalCents: 24000, charge: {} });
    await createReservation(ctx.dataSource, {
      userId: touristId,
      stay,
      status: 'cancelled',
      totalCents: 30000,
      refundCents: 30000,
      checkInOffset: 15,
      charge: { status: 'refunded' },
      refund: { amountCents: 30000 },
    });
    await createReview(ctx.dataSource, { reservation: stayReservation, rating: 5, comment: 'Atendimento impecável.' });
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('blocks tourists, anonymous visitors and partners without an approved partnership', async () => {
    await request(ctx.app.getHttpServer()).get(`${API}/partner/dashboard`).expect(401);
    const tourist = await ctx.login('pd-turista@viajar.test');
    await tourist.get(`${API}/partner/dashboard`).expect(403);
    const suspended = await ctx.login('pd-suspenso@viajar.test');
    const response = await suspended.get(`${API}/partner/dashboard`).expect(403);
    expect(response.body.error.code).toBe('PARTNER_NOT_APPROVED');
  });

  it('shows partner A only its own indicators', async () => {
    const partnerA = await ctx.login('pd-parceiro-a@viajar.test');
    const { body } = await partnerA.get(`${API}/partner/dashboard`).expect(200);
    expect(body.partner.tradeName).toBe('Parceiro A');
    expect(body.listings).toEqual({ accommodations: 1, publishedAccommodations: 1, experiences: 1, publishedExperiences: 1 });
    expect(body.lodgingOccupancy.next30Days).toMatchObject({ reserved: 2, capacity: 4, rate: 0.5 });
    expect(body.sessionOccupancy.next30Days).toMatchObject({ reserved: 2, capacity: 10, rate: 0.2 });
    expect(body.reservations).toEqual({ total: 3, pending_payment: 0, confirmed: 2, completed: 0, cancelled: 1 });
    expect(body.revenue.last6MonthsNetCents).toBe(104000);
    expect(body.upcoming.map((item: { listingName: string; guestName: string }) => [item.listingName, item.guestName])).toEqual([
      ['Pousada A', 'Pessoa'],
      ['Trilha A', 'Pessoa'],
    ]);
    expect(body.upcoming[0].startsAt).toBe(isoDay(2));
    expect(body.recentReviews).toEqual([expect.objectContaining({ rating: 5, comment: 'Atendimento impecável.', listingName: 'Pousada A' })]);
    expect(body.rating).toEqual({ average: 5, count: 1 });
  });

  it('shows partner B zeros for partner A data', async () => {
    const partnerB = await ctx.login('pd-parceiro-b@viajar.test');
    const { body } = await partnerB.get(`${API}/partner/dashboard`).expect(200);
    expect(body.partner.tradeName).toBe('Parceiro B');
    expect(body.listings).toEqual({ accommodations: 0, publishedAccommodations: 0, experiences: 0, publishedExperiences: 0 });
    expect(body.lodgingOccupancy.next30Days).toMatchObject({ reserved: 0, capacity: 0, rate: 0 });
    expect(body.reservations).toEqual({ total: 0, pending_payment: 0, confirmed: 0, completed: 0, cancelled: 0 });
    expect(body.revenue.last6MonthsNetCents).toBe(0);
    expect(body.upcoming).toEqual([]);
    expect(body.recentReviews).toEqual([]);
    const report = await partnerB.get(`${API}/partner/reports`).query({ from: isoDay(-1), to: isoDay(1) }).expect(200);
    expect(report.body.rows).toEqual([]);
    expect(report.body.totals.netCents).toBe(0);
  });

  it('exports partner A reservations without guest e-mails', async () => {
    const partnerA = await ctx.login('pd-parceiro-a@viajar.test');
    const json = await partnerA.get(`${API}/partner/reports`).query({ from: isoDay(-1), to: isoDay(1) }).expect(200);
    expect(json.body.rows).toHaveLength(3);
    expect(json.body.rows.every((row: { guestEmail: string | null }) => row.guestEmail === null)).toBe(true);
    expect(json.body.totals).toMatchObject({ chargesCents: 134000, refundsCents: 30000, netCents: 104000 });
    const csv = await partnerA.get(`${API}/partner/reports`).query({ from: isoDay(-1), to: isoDay(1), format: 'csv' }).expect(200);
    const header = csv.text.replace(/^﻿/, '').split('\r\n')[0];
    expect(header).toBe('Código;Tipo;Status;Anúncio;Parceiro;Cliente;Data do serviço;Saída;Pessoas;Total (R$);Reembolso (R$);Criada em');
    expect(csv.text).not.toContain('@viajar.test');
  });

  it('reads and updates the commercial profile', async () => {
    const partnerA = await ctx.login('pd-parceiro-a@viajar.test');
    const profile = await partnerA.get(`${API}/partner/profile`).expect(200);
    expect(profile.body.tradeName).toBe('Parceiro A');
    const updated = await partnerA.patch(`${API}/partner/profile`).send({ tradeName: 'Parceiro A Renovado', phone: '(42) 98888-7777' }).expect(200);
    expect(updated.body).toMatchObject({ tradeName: 'Parceiro A Renovado', phone: '(42) 98888-7777' });
    await partnerA.patch(`${API}/partner/profile`).send({}).expect(400);
  });
});
