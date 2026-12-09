import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { RefreshToken } from '../src/modules/auth/entities/refresh-token.entity';
import {
  createExperience,
  createPartner,
  createReservation,
  createReview,
  createStay,
  isoDay,
  seedCatalogBase,
} from './dashboard.fixtures';
import { API, cookieValue, createTestApp, DEFAULT_PASSWORD, TestApp } from './test-app';

describe('Admin dashboard, users, reports and audit (e2e)', () => {
  let ctx: TestApp;
  let adminId: string;
  let touristId: string;
  let targetId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    adminId = await ctx.createUser('adm-admin@viajar.test', ['tourist', 'admin']);
    touristId = await ctx.createUser('adm-turista@viajar.test', ['tourist']);
    targetId = await ctx.createUser('adm-alvo@viajar.test', ['tourist']);
    const ownerId = await ctx.createUser('adm-dono@viajar.test', ['tourist', 'lodging_owner']);
    const base = await seedCatalogBase(ctx.dataSource);
    const partner = await createPartner(ctx.dataSource, ownerId, 'lodging', 'Rede Guartelá');
    const stay = await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Hotel Cânion',
      ratingAvg: 4,
      ratingCount: 2,
      quantity: 2,
      availabilityDays: [
        { offset: 1, reserved: 2 },
        { offset: 2, reserved: 1 },
        { offset: -5, reserved: 1 },
        { offset: -6, reserved: 0 },
      ],
    });
    const trail = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.trailCategory.id,
      name: 'Trilha guiada',
    });
    const confirmed = await createReservation(ctx.dataSource, {
      userId: touristId,
      stay,
      status: 'confirmed',
      totalCents: 60000,
      charge: {},
    });
    await createReservation(ctx.dataSource, {
      userId: touristId,
      stay,
      status: 'cancelled',
      totalCents: 40000,
      refundCents: 20000,
      charge: { status: 'refunded' },
      refund: { amountCents: 20000 },
    });
    await createReservation(ctx.dataSource, { userId: touristId, experience: trail, status: 'completed', totalCents: 24000, charge: {} });
    await createReservation(ctx.dataSource, { userId: touristId, experience: trail, status: 'pending_payment', totalCents: 12000, charge: { status: 'declined' } });
    await createReview(ctx.dataSource, { reservation: confirmed, rating: 4, comment: 'Bom.' });
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('answers 401 without session and 403 for a tourist', async () => {
    await request(ctx.app.getHttpServer()).get(`${API}/admin/dashboard`).expect(401);
    const tourist = await ctx.login('adm-turista@viajar.test');
    const response = await tourist.get(`${API}/admin/dashboard`).expect(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    await tourist.get(`${API}/admin/users`).expect(403);
    await tourist.get(`${API}/admin/reports/reservations`).query({ from: isoDay(-1), to: isoDay(0) }).expect(403);
    await tourist.get(`${API}/admin/audit-logs`).expect(403);
  });

  it('computes the platform indicators from the database', async () => {
    const admin = await ctx.login('adm-admin@viajar.test');
    const { body } = await admin.get(`${API}/admin/dashboard`).expect(200);
    expect(body.users).toEqual({ total: 4, active: 4, suspended: 0 });
    expect(body.partners).toEqual({ approved: 1, pending: 0, total: 1 });
    expect(body.listings).toEqual({ publishedAccommodations: 1, totalAccommodations: 1, publishedExperiences: 1, totalExperiences: 1 });
    expect(body.reservations).toEqual({ total: 4, pending_payment: 1, confirmed: 1, completed: 1, cancelled: 1 });
    expect(body.occupancy.next30Days).toMatchObject({ reserved: 3, capacity: 4, rate: 0.75 });
    expect(body.occupancy.last30Days).toMatchObject({ reserved: 1, capacity: 4, rate: 0.25 });
    expect(body.topExperiences).toEqual([expect.objectContaining({ name: 'Trilha guiada', bookings: 1, revenueCents: 24000 })]);
    expect(body.revenue).toMatchObject({ totalChargesCents: 124000, totalRefundsCents: 20000, totalNetCents: 104000 });
    expect(body.revenue.byMonth).toHaveLength(6);
    expect(body.revenue.byMonth[5].netCents).toBe(104000);
    expect(body.accommodationRating).toEqual({ average: 4, count: 2 });
    expect(body.reservationsPerDay).toHaveLength(30);
    expect(body.reservationsPerDay.reduce((total: number, day: { count: number }) => total + day.count, 0)).toBe(4);
  });

  it('lists and filters users', async () => {
    const admin = await ctx.login('adm-admin@viajar.test');
    const owners = await admin.get(`${API}/admin/users`).query({ role: 'lodging_owner' }).expect(200);
    expect(owners.body.data).toEqual([
      expect.objectContaining({ email: 'adm-dono@viajar.test', partner: expect.objectContaining({ status: 'approved' }) }),
    ]);
    const search = await admin.get(`${API}/admin/users`).query({ q: 'ALVO' }).expect(200);
    expect(search.body.data.map((user: { id: string }) => user.id)).toEqual([targetId]);
  });

  it('suspends a user, revokes the sessions and writes the audit row', async () => {
    const login = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'adm-alvo@viajar.test', password: DEFAULT_PASSWORD })
      .expect(200);
    const refresh = cookieValue(login.headers['set-cookie'] as unknown as string[], 'vj_refresh');
    const access = cookieValue(login.headers['set-cookie'] as unknown as string[], 'vj_access');

    const admin = await ctx.login('adm-admin@viajar.test');
    const self = await admin.patch(`${API}/admin/users/${adminId}/status`).send({ status: 'suspended' }).expect(409);
    expect(self.body.error.message).toBe('Você não pode suspender a própria conta.');

    const suspended = await admin.patch(`${API}/admin/users/${targetId}/status`).send({ status: 'suspended', reason: 'Fraude' }).expect(200);
    expect(suspended.body.status).toBe('suspended');

    const tokens = await ctx.dataSource.getRepository(RefreshToken).find({ where: { userId: targetId } });
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.every((token) => token.revokedAt !== null)).toBe(true);
    await request(ctx.app.getHttpServer()).post(`${API}/auth/refresh`).set('Cookie', `vj_refresh=${refresh}`).expect(401);
    await request(ctx.app.getHttpServer()).get(`${API}/auth/me`).set('Cookie', `vj_access=${access}`).expect(401);

    const audit = await ctx.dataSource.getRepository(AuditLog).findOneByOrFail({ action: 'user.status_change', entityId: targetId });
    expect(audit).toMatchObject({ actorId: adminId, entity: 'user', payload: { status: 'suspended', reason: 'Fraude' } });

    const logs = await admin.get(`${API}/admin/audit-logs`).query({ action: 'user.status_change', from: isoDay(-1), to: isoDay(1) }).expect(200);
    expect(logs.body.data).toEqual([
      expect.objectContaining({ entityId: targetId, actor: { id: adminId, name: 'Pessoa de Teste', email: 'adm-admin@viajar.test' } }),
    ]);

    await admin.patch(`${API}/admin/users/${targetId}/status`).send({ status: 'active' }).expect(200);
    await admin.patch(`${API}/admin/users/7c9e6679-7425-40de-944b-e07fc1f90ae7/status`).send({ status: 'active' }).expect(404);
  });

  it('orders audit logs newest first with a stable id tiebreaker', async () => {
    const repository = ctx.dataSource.getRepository(AuditLog);
    const instant = new Date('2026-12-01T12:00:00Z');
    const saved = await repository.save(
      ['a', 'b', 'c'].map((suffix) =>
        repository.create({ actorId: adminId, action: 'test.ordering', entity: 'user', entityId: `ordering-${suffix}`, payload: null, ip: null, createdAt: instant }),
      ),
    );
    const admin = await ctx.login('adm-admin@viajar.test');
    const query = { action: 'test.ordering', from: '2026-11-30', to: '2026-12-02' };
    const first = await admin.get(`${API}/admin/audit-logs`).query(query).expect(200);
    const expected = saved.map((log) => log.id).sort().reverse();
    expect(first.body.data.map((log: { id: string }) => log.id)).toEqual(expected);
    const again = await admin.get(`${API}/admin/audit-logs`).query(query).expect(200);
    expect(again.body.data.map((log: { id: string }) => log.id)).toEqual(expected);
  });

  it('protects role changes', async () => {
    const admin = await ctx.login('adm-admin@viajar.test');
    const selfDemote = await admin.put(`${API}/admin/users/${adminId}/roles`).send({ roles: ['tourist'] }).expect(409);
    expect(selfDemote.body.error.message).toBe('Você não pode remover o seu próprio acesso de administrador.');
    const partnerRole = await admin.put(`${API}/admin/users/${touristId}/roles`).send({ roles: ['lodging_owner'] }).expect(409);
    expect(partnerRole.body.error.code).toBe('PARTNER_NOT_APPROVED');
    const promoted = await admin.put(`${API}/admin/users/${touristId}/roles`).send({ roles: ['admin'] }).expect(200);
    expect(promoted.body.roles).toEqual(['admin', 'tourist']);
    const audit = await ctx.dataSource.getRepository(AuditLog).count({ where: { action: 'user.roles_update', entityId: touristId } });
    expect(audit).toBe(1);
  });

  it('builds reservation and financial reports in JSON and pt-BR CSV', async () => {
    const admin = await ctx.login('adm-admin@viajar.test');
    const range = { from: isoDay(-1), to: isoDay(1) };
    const json = await admin.get(`${API}/admin/reports/reservations`).query(range).expect(200);
    expect(json.body.rows).toHaveLength(4);
    expect(json.body.totals.count).toEqual({ total: 4, pending_payment: 1, confirmed: 1, completed: 1, cancelled: 1 });

    const csv = await admin.get(`${API}/admin/reports/reservations`).query({ ...range, format: 'csv' }).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.headers['content-disposition']).toContain(`reservas-${range.from}-a-${range.to}.csv`);
    const lines = csv.text.replace(/^﻿/, '').trim().split('\r\n');
    expect(lines[0]).toBe('Código;Tipo;Status;Anúncio;Parceiro;Cliente;E-mail;Data do serviço;Saída;Pessoas;Total (R$);Reembolso (R$);Criada em');
    expect(lines).toHaveLength(5);
    expect(lines.some((line) => line.includes(';Confirmada;Hotel Cânion;Rede Guartelá;') && line.includes(';600,00;0,00;'))).toBe(true);

    const financial = await admin.get(`${API}/admin/reports/financial`).query(range).expect(200);
    expect(financial.body.totals).toEqual({ chargesCents: 124000, refundsCents: 20000, declinedCount: 1, netCents: 104000 });
    const financialCsv = await admin.get(`${API}/admin/reports/financial`).query({ ...range, format: 'csv' }).expect(200);
    expect(financialCsv.text).toContain('Referência;Reserva;Anúncio;Tipo;Método;Status;Valor (R$);Processado em');
    expect(financialCsv.text).toContain('Reembolso;Pix (demonstração);Aprovado;200,00');

    const invalid = await admin.get(`${API}/admin/reports/financial`).query({ from: '2025-01-01', to: '2026-12-31' }).expect(400);
    expect(invalid.body.error.code).toBe('INVALID_DATE_RANGE');
    await admin.get(`${API}/admin/reports/financial`).query({ from: isoDay(1), to: isoDay(0) }).expect(400);
  });
});
