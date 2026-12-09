import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { Notification } from '../src/modules/notifications/entities/notification.entity';
import { API, createTestApp, TestApp } from './test-app';

describe('Partners and admin authorization (e2e)', () => {
  let ctx: TestApp;

  beforeAll(async () => {
    ctx = await createTestApp();
    await ctx.createUser('admin@viajar.test', ['tourist', 'admin']);
    await ctx.createUser('turista@viajar.test', ['tourist']);
    await ctx.createUser('candidata@viajar.test', ['tourist']);
    await ctx.createUser('recusado@viajar.test', ['tourist']);
  });

  afterAll(async () => {
    await ctx.close();
  });

  const application = {
    kind: 'experience',
    tradeName: 'Trilhas do Iguaçu',
    document: '11.222.333/0001-81',
    phone: '(45) 99876-5432',
    description: 'Passeios guiados de barco e trilhas leves perto das Cataratas.',
  };

  it('answers 401 on admin routes without a session', async () => {
    const response = await request(ctx.app.getHttpServer()).get(`${API}/admin/partners`).expect(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('answers 403 FORBIDDEN when a tourist calls an admin route', async () => {
    const tourist = await ctx.login('turista@viajar.test');
    const response = await tourist.get(`${API}/admin/partners`).expect(403);
    expect(response.body.error).toEqual({ code: 'FORBIDDEN', message: 'Você não tem permissão para esta ação.' });
  });

  it('rejects an invalid CPF/CNPJ', async () => {
    const candidate = await ctx.login('candidata@viajar.test');
    const response = await candidate
      .post(`${API}/partners/apply`)
      .send({ ...application, document: '11.111.111/1111-11' })
      .expect(400);
    expect(response.body.error.details).toEqual([{ field: 'document', message: 'Informe um CPF ou CNPJ válido' }]);
  });

  it('runs the full approval flow: apply, admin approves, role granted, notification and audit written', async () => {
    const candidate = await ctx.login('candidata@viajar.test');
    const applied = await candidate.post(`${API}/partners/apply`).send(application).expect(201);
    expect(applied.body).toMatchObject({ status: 'pending', kind: 'experience', document: '11222333000181' });

    const duplicate = await candidate.post(`${API}/partners/apply`).send(application).expect(409);
    expect(duplicate.body.error.code).toBe('PARTNER_ALREADY_APPLIED');

    const before = await candidate.get(`${API}/auth/me`).expect(200);
    expect(before.body.user.roles).toEqual(['tourist']);
    expect(before.body.user.partner.status).toBe('pending');

    const admin = await ctx.login('admin@viajar.test');
    const list = await admin.get(`${API}/admin/partners`).query({ status: 'pending' }).expect(200);
    expect(list.body.meta).toMatchObject({ page: 1, total: 1, totalPages: 1 });
    expect(list.body.data[0].applicant.email).toBe('candidata@viajar.test');

    const adminNotifications = await admin.get(`${API}/notifications/unread-count`).expect(200);
    expect(adminNotifications.body.count).toBe(1);

    const approved = await admin.post(`${API}/admin/partners/${applied.body.id}/approve`).expect(200);
    expect(approved.body.status).toBe('approved');

    const again = await admin.post(`${API}/admin/partners/${applied.body.id}/approve`).expect(409);
    expect(again.body.error.code).toBe('CONFLICT');

    const after = await candidate.get(`${API}/auth/me`).expect(200);
    expect(after.body.user.roles).toEqual(expect.arrayContaining(['tourist', 'experience_provider']));
    expect(after.body.user.partner).toMatchObject({ status: 'approved', tradeName: 'Trilhas do Iguaçu' });

    const notifications = await candidate.get(`${API}/notifications`).expect(200);
    expect(notifications.body.data[0]).toMatchObject({ type: 'partner_approved', title: 'Parceria aprovada', readAt: null });
    const read = await candidate.patch(`${API}/notifications/${notifications.body.data[0].id}/read`).expect(200);
    expect(read.body.readAt).not.toBeNull();
    const unread = await candidate.get(`${API}/notifications/unread-count`).expect(200);
    expect(unread.body.count).toBe(0);

    const logs = await ctx.dataSource.getRepository(AuditLog).find({ where: { action: 'partner.approve' } });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ entity: 'partner_profile', entityId: applied.body.id });
  });

  it('hides notifications of other users with 404', async () => {
    const candidate = await ctx.login('candidata@viajar.test');
    const notifications = await candidate.get(`${API}/notifications`).expect(200);
    const tourist = await ctx.login('turista@viajar.test');
    await tourist.patch(`${API}/notifications/${notifications.body.data[0].id}/read`).expect(404);
  });

  it('rejects an application with a reason and lets the user apply again', async () => {
    const applicant = await ctx.login('recusado@viajar.test');
    const applied = await applicant
      .post(`${API}/partners/apply`)
      .send({ ...application, kind: 'lodging', tradeName: 'Pousada Recusada', document: '444.555.666-01' })
      .expect(400);
    expect(applied.body.error.code).toBe('VALIDATION_FAILED');
    const valid = await applicant
      .post(`${API}/partners/apply`)
      .send({ ...application, kind: 'lodging', tradeName: 'Pousada Recusada', document: '529.982.247-25' })
      .expect(201);
    const admin = await ctx.login('admin@viajar.test');
    await admin.post(`${API}/admin/partners/${valid.body.id}/reject`).send({ reason: 'x' }).expect(400);
    const rejected = await admin
      .post(`${API}/admin/partners/${valid.body.id}/reject`)
      .send({ reason: 'Documento não confere com o nome comercial.' })
      .expect(200);
    expect(rejected.body).toMatchObject({ status: 'rejected', rejectionReason: 'Documento não confere com o nome comercial.' });
    const me = await applicant.get(`${API}/auth/me`).expect(200);
    expect(me.body.user.roles).toEqual(['tourist']);
    await applicant.post(`${API}/partners/apply`).send({ ...application, document: '529.982.247-25' }).expect(201);
  });

  it('returns status counts with the list regardless of the filter', async () => {
    const admin = await ctx.login('admin@viajar.test');
    const all = await admin.get(`${API}/admin/partners`).expect(200);
    expect(all.body.counts).toEqual({ pending: 1, approved: 1, rejected: 0, suspended: 0 });
    const approved = await admin.get(`${API}/admin/partners`).query({ status: 'approved' }).expect(200);
    expect(approved.body.meta.total).toBe(1);
    expect(approved.body.counts).toEqual(all.body.counts);
  });

  it('serves the partner detail only to admins', async () => {
    const admin = await ctx.login('admin@viajar.test');
    const list = await admin.get(`${API}/admin/partners`).query({ status: 'approved' }).expect(200);
    const id = list.body.data[0].id;
    const detail = await admin.get(`${API}/admin/partners/${id}`).expect(200);
    expect(detail.body).toMatchObject({
      id,
      status: 'approved',
      tradeName: 'Trilhas do Iguaçu',
      applicant: { email: 'candidata@viajar.test' },
    });
    await request(ctx.app.getHttpServer()).get(`${API}/admin/partners/${id}`).expect(401);
    const tourist = await ctx.login('turista@viajar.test');
    await tourist.get(`${API}/admin/partners/${id}`).expect(403);
    const missing = await admin.get(`${API}/admin/partners/0b7d2c55-2b0b-4c1e-9d43-7d5bb2f0c111`).expect(404);
    expect(missing.body.error).toEqual({ code: 'NOT_FOUND', message: 'Parceiro não encontrado.' });
    await admin.get(`${API}/admin/partners/not-a-uuid`).expect(400);
  });

  it('orders notifications by creation time and breaks same-second ties by insertion order, newest first', async () => {
    const userId = await ctx.createUser('ordem@viajar.test', ['tourist']);
    const repository = ctx.dataSource.getRepository(Notification);
    const sameInstant = new Date('2026-12-01T12:00:00Z');
    const rows = await repository.save(
      ['Primeira', 'Segunda', 'Terceira'].map((title) =>
        repository.create({ userId, type: 'system', title, body: 'Aviso de teste.', link: null, readAt: null, createdAt: sameInstant }),
      ),
    );
    await repository.save(
      repository.create({ userId, type: 'system', title: 'Mais recente', body: 'Aviso de teste.', link: null, readAt: null, createdAt: new Date('2026-12-02T12:00:00Z') }),
    );
    const session = await ctx.login('ordem@viajar.test');
    const first = await session.get(`${API}/notifications`).expect(200);
    const tiedIds = rows.map((row) => row.id).reverse();
    expect(first.body.data.map((item: { title: string }) => item.title)[0]).toBe('Mais recente');
    expect(first.body.data.slice(1).map((item: { id: string }) => item.id)).toEqual(tiedIds);
    const paged = await session.get(`${API}/notifications`).query({ pageSize: 2, page: 2 }).expect(200);
    expect(paged.body.data.map((item: { id: string }) => item.id)).toEqual(tiedIds.slice(1));
  });

  it('answers 404 for an unknown partner application', async () => {
    const admin = await ctx.login('admin@viajar.test');
    const response = await admin.post(`${API}/admin/partners/0b7d2c55-2b0b-4c1e-9d43-7d5bb2f0c111/approve`).expect(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
