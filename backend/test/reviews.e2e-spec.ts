import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { Accommodation } from '../src/modules/lodging/entities/accommodation.entity';
import { Notification } from '../src/modules/notifications/entities/notification.entity';
import {
  approvedCard,
  createPartner,
  createStay,
  ensureGeo,
  GeoFixture,
  lodgingSelection,
  PartnerFixture,
  StayFixture,
} from './reservations-fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Reviews and moderation (e2e)', () => {
  let ctx: TestApp;
  let geo: GeoFixture;
  let partner: PartnerFixture;
  let otherPartner: PartnerFixture;
  let stay: StayFixture;
  let tourist: Agent;
  let reporter: Agent;
  let partnerAgent: Agent;
  let adminId: string;
  let completedCode: string;
  let reviewId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    geo = await ensureGeo(ctx);
    partner = await createPartner(ctx, 'pousada-reviews@viajar.test', 'lodging');
    otherPartner = await createPartner(ctx, 'outra-reviews@viajar.test', 'lodging');
    await ctx.createUser('diego@viajar.test', ['tourist']);
    await ctx.createUser('elisa@viajar.test', ['tourist']);
    adminId = await ctx.createUser('admin-reviews@viajar.test', ['tourist', 'admin']);
    stay = await createStay(ctx, geo, partner, { basePriceCents: 18000 });
    tourist = await ctx.login('diego@viajar.test');
    reporter = await ctx.login('elisa@viajar.test');
    partnerAgent = await ctx.login(partner.email);
  });

  afterAll(async () => {
    await ctx.close();
  });

  const reserveAndPay = async (offset: number) => {
    const created = await tourist
      .post(`${API}/reservations`)
      .send({ selection: lodgingSelection(stay.unitId, offset, 1), idempotencyKey: randomUUID() })
      .expect(201);
    await tourist.post(`${API}/reservations/${created.body.code}/pay`).send(approvedCard).expect(200);
    return created.body.code as string;
  };

  it('refuses reviews before the reservation is completed (RN13)', async () => {
    const code = await reserveAndPay(4);
    const response = await tourist
      .post(`${API}/reviews`)
      .send({ reservationCode: code, rating: 5, comment: 'Ainda nem fui, mas parece ótimo.' })
      .expect(422);
    expect(response.body.error.code).toBe('REVIEW_NOT_ALLOWED');
  });

  it('allows the review after completion, recomputes the rating and notifies the partner', async () => {
    completedCode = await reserveAndPay(0);
    await partnerAgent.post(`${API}/partner/reservations/${completedCode}/complete`).expect(200);

    const pending = await tourist.get(`${API}/reviews/pending`).expect(200);
    expect(pending.body.map((item: { reservationCode: string }) => item.reservationCode)).toContain(completedCode);

    await reporter
      .post(`${API}/reviews`)
      .send({ reservationCode: completedCode, rating: 1, comment: 'Tentando avaliar a reserva de outra pessoa.' })
      .expect(404);

    const created = await tourist
      .post(`${API}/reviews`)
      .send({ reservationCode: completedCode, rating: 4, title: 'Café da manhã caprichado', comment: 'Quarto limpo e equipe muito atenciosa.' })
      .expect(201);
    reviewId = created.body.id;
    expect(created.body).toMatchObject({
      rating: 4,
      title: 'Café da manhã caprichado',
      status: 'published',
      author: { name: 'Pessoa de Teste' },
      listing: { kind: 'lodging', id: stay.accommodationId },
      partnerReply: null,
    });

    const duplicate = await tourist
      .post(`${API}/reviews`)
      .send({ reservationCode: completedCode, rating: 5, comment: 'Avaliando de novo a mesma reserva.' })
      .expect(409);
    expect(duplicate.body.error.code).toBe('REVIEW_ALREADY_EXISTS');

    const accommodation = await ctx.dataSource.manager.getRepository(Accommodation).findOneByOrFail({ id: stay.accommodationId });
    expect(accommodation).toMatchObject({ ratingAvg: 4, ratingCount: 1 });

    const notice = await ctx.dataSource.manager
      .getRepository(Notification)
      .findOneBy({ userId: partner.userId, type: 'review_received' });
    expect(notice).not.toBeNull();

    const detail = await tourist.get(`${API}/reservations/${completedCode}`).expect(200);
    expect(detail.body.actions.canReview).toBe(false);
    expect(detail.body.review).toMatchObject({ id: reviewId, rating: 4 });

    const pendingAfter = await tourist.get(`${API}/reviews/pending`).expect(200);
    expect(pendingAfter.body.map((item: { reservationCode: string }) => item.reservationCode)).not.toContain(completedCode);

    const mine = await tourist.get(`${API}/reviews/mine`).expect(200);
    expect(mine.body.data[0].id).toBe(reviewId);
  });

  it('lists published reviews publicly with sorting', async () => {
    const response = await request(ctx.app.getHttpServer())
      .get(`${API}/reviews/accommodation/${stay.accommodationId}`)
      .query({ sort: 'rating_desc' })
      .expect(200);
    expect(response.body.meta.total).toBe(1);
    expect(response.body.data[0]).toMatchObject({ id: reviewId, rating: 4 });
    await request(ctx.app.getHttpServer()).get(`${API}/reviews/accommodation/${stay.accommodationId}`).query({ sort: 'worst' }).expect(400);
    const empty = await request(ctx.app.getHttpServer()).get(`${API}/reviews/experience/${randomUUID()}`).expect(200);
    expect(empty.body.data).toEqual([]);
  });

  it('lets only the listing owner reply and edit the reply', async () => {
    const outsider = await ctx.login(otherPartner.email);
    await outsider.post(`${API}/reviews/${reviewId}/reply`).send({ reply: 'Obrigado!' }).expect(404);
    await tourist.post(`${API}/reviews/${reviewId}/reply`).send({ reply: 'Eu mesmo respondo.' }).expect(404);
    const replied = await partnerAgent
      .post(`${API}/reviews/${reviewId}/reply`)
      .send({ reply: 'Obrigado pela visita, volte sempre!' })
      .expect(200);
    expect(replied.body.partnerReply).toBe('Obrigado pela visita, volte sempre!');
    expect(replied.body.partnerRepliedAt).not.toBeNull();
    const edited = await partnerAgent.post(`${API}/reviews/${reviewId}/reply`).send({ reply: 'Resposta revisada' }).expect(200);
    expect(edited.body.partnerReply).toBe('Resposta revisada');

    const partnerReviews = await partnerAgent.get(`${API}/partner/reviews`).expect(200);
    expect(partnerReviews.body.data.map((item: { id: string }) => item.id)).toContain(reviewId);
    const outsiderReviews = await outsider.get(`${API}/partner/reviews`).expect(200);
    expect(outsiderReviews.body.data).toEqual([]);
  });

  it('handles reports and admin moderation that hides the review and recomputes the rating', async () => {
    const own = await tourist.post(`${API}/reviews/${reviewId}/report`).send({ reason: 'Quero denunciar a minha.' }).expect(403);
    expect(own.body.error.code).toBe('FORBIDDEN');

    const reported = await reporter
      .post(`${API}/reviews/${reviewId}/report`)
      .send({ reason: 'Conteúdo enganoso sobre a pousada.' })
      .expect(201);
    expect(reported.body.message).toBe('Denúncia enviada. Nossa equipe vai analisar a avaliação.');
    await reporter.post(`${API}/reviews/${reviewId}/report`).send({ reason: 'Denunciando de novo.' }).expect(409);

    const adminNotice = await ctx.dataSource.manager.getRepository(Notification).findOneBy({ userId: adminId, type: 'review_reported' });
    expect(adminNotice).not.toBeNull();

    await tourist.get(`${API}/admin/review-reports`).expect(403);
    const admin = await ctx.login('admin-reviews@viajar.test');
    const reports = await admin.get(`${API}/admin/review-reports`).query({ status: 'open' }).expect(200);
    expect(reports.body.data).toHaveLength(1);
    expect(reports.body.data[0]).toMatchObject({ status: 'open', reporter: { name: 'Pessoa de Teste' }, review: { id: reviewId } });

    const resolved = await admin
      .post(`${API}/admin/review-reports/${reports.body.data[0].id}/resolve`)
      .send({ action: 'hide', note: 'Informação falsa confirmada.' })
      .expect(200);
    expect(resolved.body).toMatchObject({ status: 'resolved', resolutionNote: 'Informação falsa confirmada.', review: { status: 'hidden' } });

    await admin
      .post(`${API}/admin/review-reports/${reports.body.data[0].id}/resolve`)
      .send({ action: 'keep' })
      .expect(409);

    const accommodation = await ctx.dataSource.manager.getRepository(Accommodation).findOneByOrFail({ id: stay.accommodationId });
    expect(accommodation).toMatchObject({ ratingAvg: 0, ratingCount: 0 });
    const publicList = await request(ctx.app.getHttpServer()).get(`${API}/reviews/accommodation/${stay.accommodationId}`).expect(200);
    expect(publicList.body.data).toEqual([]);
    await reporter.post(`${API}/reviews/${reviewId}/report`).send({ reason: 'Escondida já.' }).expect(404);

    const audit = await ctx.dataSource.manager.getRepository(AuditLog).findOneBy({ action: 'review_report.resolve' });
    expect(audit).toMatchObject({ actorId: adminId, entity: 'review_report' });
  });
});
