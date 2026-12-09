import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { hashToken } from '../src/modules/auth/token.util';
import { NewsletterSubscription } from '../src/modules/content/entities/newsletter-subscription.entity';
import { Promotion } from '../src/modules/content/entities/promotion.entity';
import { UserProfile } from '../src/modules/users/entities/user-profile.entity';
import {
  createExperience,
  createPartner,
  createReservation,
  createReview,
  createStay,
  seedCatalogBase,
} from './dashboard.fixtures';
import { API, createTestApp, TestApp } from './test-app';

describe('Content, newsletter and landing aggregate (e2e)', () => {
  let ctx: TestApp;
  let adminId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    adminId = await ctx.createUser('cont-admin@viajar.test', ['tourist', 'admin']);
    await ctx.createUser('cont-turista@viajar.test', ['tourist']);
    const reviewerId = await ctx.createUser('cont-avaliadora@viajar.test', ['tourist']);
    await ctx.dataSource.getRepository(UserProfile).update({ userId: reviewerId }, { city: 'Curitiba' });
    const ownerId = await ctx.createUser('cont-dono@viajar.test', ['tourist', 'lodging_owner']);
    const pendingId = await ctx.createUser('cont-pendente@viajar.test', ['tourist']);
    const base = await seedCatalogBase(ctx.dataSource);
    const partner = await createPartner(ctx.dataSource, ownerId, 'lodging', 'Pousadas do Guartelá');
    await createPartner(ctx.dataSource, pendingId, 'experience', 'Aguardando Análise', 'pending');
    const stay = await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Pousada Mirante',
      ratingAvg: 4.8,
      ratingCount: 2,
      bookingCount: 2,
      priceCents: 38000,
    });
    await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Hospedagem em rascunho',
      status: 'draft',
    });
    const experience = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.otherDestination.id,
      categoryId: base.trailCategory.id,
      name: 'Passeio de trem',
    });
    const great = await createReservation(ctx.dataSource, { userId: reviewerId, stay, status: 'completed', totalCents: 76000 });
    const weak = await createReservation(ctx.dataSource, { userId: reviewerId, stay, status: 'completed', totalCents: 76000 });
    const hidden = await createReservation(ctx.dataSource, { userId: reviewerId, experience, status: 'completed', totalCents: 24000 });
    await createReview(ctx.dataSource, { reservation: great, rating: 5, comment: 'Vista linda do cânion e café caprichado.' });
    await createReview(ctx.dataSource, { reservation: weak, rating: 3, comment: 'Quarto pequeno.' });
    await createReview(ctx.dataSource, { reservation: hidden, rating: 5, comment: 'Oculta pela moderação.', status: 'hidden' });
    const now = Date.now();
    await ctx.dataSource.getRepository(Promotion).save([
      { title: 'Inverno nos Campos', subtitle: 'Fondue e lareira.', season: 'winter', startsAt: new Date(now - 86_400_000), endsAt: new Date(now + 10 * 86_400_000), active: true },
      { title: 'Verão no Litoral', subtitle: 'Sol e mar.', season: 'summer', startsAt: new Date(now + 20 * 86_400_000), endsAt: new Date(now + 60 * 86_400_000), active: true },
      { title: 'Promoção encerrada', subtitle: 'Já foi.', season: 'autumn', startsAt: new Date(now - 60 * 86_400_000), endsAt: new Date(now - 30 * 86_400_000), active: true },
    ]);
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('serves the landing aggregate anonymously with database data only', async () => {
    const response = await request(ctx.app.getHttpServer()).get(`${API}/public/landing`).expect(200);
    const body = response.body;
    expect(response.headers['cache-control']).toBe('public, max-age=60');
    expect(body.activePromotion).toMatchObject({ title: 'Inverno nos Campos', season: 'winter' });
    expect(body.stats).toEqual({
      publishedAccommodations: 1,
      publishedExperiences: 1,
      publishedDestinations: 2,
      approvedPartners: 1,
    });
    expect(body.regions).toEqual([
      expect.objectContaining({ code: 'campos-gerais', destinationCount: 1, accommodationCount: 1, experienceCount: 0 }),
      expect.objectContaining({ code: 'litoral', destinationCount: 1, accommodationCount: 0, experienceCount: 1 }),
    ]);
    expect(body.featuredDestinations).toEqual([
      expect.objectContaining({ slug: 'tibagi', region: { code: 'campos-gerais', name: 'Campos Gerais', color: '#aa8844' }, accommodationCount: 1 }),
    ]);
    const featuredCategories = body.featuredDestinations[0].categories as { scope: string; slug: string; name: string }[];
    expect(featuredCategories.length).toBeGreaterThan(0);
    expect(featuredCategories.some((category) => category.scope === 'accommodation')).toBe(true);
    expect(featuredCategories.some((category) => category.scope === 'experience')).toBe(false);
    expect(body.featuredDestinations[0].tags).toEqual(featuredCategories.map((category) => `${category.scope}:${category.slug}`));
    expect(body.recommendedStays.map((stay: { name: string }) => stay.name)).toEqual(['Pousada Mirante']);
    expect(body.recommendedStays[0]).toMatchObject({ fromPriceCents: 38000, ratingAvg: 4.8 });
    expect(body.experiences.map((item: { name: string }) => item.name)).toEqual(['Passeio de trem']);
    expect(body.testimonials).toEqual([
      expect.objectContaining({
        rating: 5,
        comment: 'Vista linda do cânion e café caprichado.',
        authorFirstName: 'Pessoa',
        authorCity: 'Curitiba',
        listingName: 'Pousada Mirante',
        coverImage: expect.any(String),
      }),
    ]);
    expect(body.seasons.map((season: { season: string; promotions: unknown[] }) => [season.season, season.promotions.length])).toEqual([
      ['summer', 1],
      ['autumn', 0],
      ['winter', 1],
      ['spring', 0],
    ]);
    expect(body.articles).toEqual([]);
  });

  it('lists only active promotions', async () => {
    const response = await request(ctx.app.getHttpServer()).get(`${API}/promotions/active`).expect(200);
    expect(response.body.data.map((promotion: { title: string }) => promotion.title)).toEqual(['Inverno nos Campos']);
  });

  it('lets the admin manage articles with audit, and exposes only published ones', async () => {
    await (await ctx.login('cont-turista@viajar.test')).post(`${API}/admin/articles`).send({}).expect(403);
    const admin = await ctx.login('cont-admin@viajar.test');
    const draft = await admin
      .post(`${API}/admin/articles`)
      .send({ title: 'Guia do Guartelá', excerpt: 'Tudo para visitar o cânion.', body: 'Texto longo do guia com várias dicas.' })
      .expect(201);
    expect(draft.body).toMatchObject({ slug: 'guia-do-guartela', status: 'draft', publishedAt: null, authorName: 'Pessoa de Teste' });
    await request(ctx.app.getHttpServer()).get(`${API}/articles/guia-do-guartela`).expect(404);
    const duplicate = await admin
      .post(`${API}/admin/articles`)
      .send({ title: 'Guia do Guartelá', excerpt: 'Outro resumo qualquer.', body: 'Outro texto longo para o guia.' })
      .expect(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');

    const published = await admin.patch(`${API}/admin/articles/${draft.body.id}`).send({ status: 'published' }).expect(200);
    expect(published.body.publishedAt).not.toBeNull();
    const article = await request(ctx.app.getHttpServer()).get(`${API}/articles/guia-do-guartela`).expect(200);
    expect(article.body).toMatchObject({ title: 'Guia do Guartelá', body: 'Texto longo do guia com várias dicas.' });
    const list = await request(ctx.app.getHttpServer()).get(`${API}/articles`).expect(200);
    expect(list.body.meta.total).toBe(1);

    const landing = await request(ctx.app.getHttpServer()).get(`${API}/public/landing`).expect(200);
    expect(landing.body.articles.map((item: { slug: string }) => item.slug)).toEqual(['guia-do-guartela']);

    const logs = await ctx.dataSource.getRepository(AuditLog).find({ where: { entity: 'article' } });
    expect(logs.map((log) => log.action).sort()).toEqual(['article.create', 'article.update']);
    expect(logs.every((log) => log.actorId === adminId)).toBe(true);

    await admin.delete(`${API}/admin/articles/${draft.body.id}`).expect(204);
    await request(ctx.app.getHttpServer()).get(`${API}/articles/guia-do-guartela`).expect(404);
  });

  it('lets the admin manage promotions', async () => {
    const admin = await ctx.login('cont-admin@viajar.test');
    const now = Date.now();
    const created = await admin
      .post(`${API}/admin/promotions`)
      .send({
        title: 'Primavera das flores',
        subtitle: 'Holambra paranaense.',
        season: 'spring',
        startsAt: new Date(now - 3_600_000).toISOString(),
        endsAt: new Date(now + 3_600_000).toISOString(),
      })
      .expect(201);
    expect(created.body).toMatchObject({ season: 'spring', active: true, coupon: null });
    const invalid = await admin
      .patch(`${API}/admin/promotions/${created.body.id}`)
      .send({ endsAt: new Date(now - 7_200_000).toISOString() })
      .expect(400);
    expect(invalid.body.error.code).toBe('INVALID_DATE_RANGE');
    await admin.patch(`${API}/admin/promotions/${created.body.id}`).send({ active: false }).expect(200);
    const page = await admin.get(`${API}/admin/promotions`).query({ active: 'false' }).expect(200);
    expect(page.body.data.map((promotion: { title: string }) => promotion.title)).toEqual(['Primavera das flores']);
    await admin.delete(`${API}/admin/promotions/${created.body.id}`).expect(204);
    const audit = await ctx.dataSource.getRepository(AuditLog).count({ where: { entity: 'promotion' } });
    expect(audit).toBe(3);
  });

  it('subscribes to the newsletter idempotently, confirms and unsubscribes by token', async () => {
    const server = ctx.app.getHttpServer();
    const first = await request(server).post(`${API}/newsletter/subscribe`).send({ email: '  Leitora@Viajar.test ' }).expect(200);
    const second = await request(server).post(`${API}/newsletter/subscribe`).send({ email: 'leitora@viajar.test' }).expect(200);
    expect(second.body.message).toBe(first.body.message);
    const repository = ctx.dataSource.getRepository(NewsletterSubscription);
    expect(await repository.count({ where: { email: 'leitora@viajar.test' } })).toBe(1);

    const token = 'a'.repeat(64);
    await repository.update({ email: 'leitora@viajar.test' }, { confirmTokenHash: hashToken(token) });
    const confirmed = await request(server).get(`${API}/newsletter/confirm`).query({ token }).expect(200);
    expect(confirmed.body.status).toBe('confirmed');
    await request(server).get(`${API}/newsletter/confirm`).query({ token }).expect(200);

    await request(server).post(`${API}/newsletter/subscribe`).send({ email: 'leitora@viajar.test' }).expect(200);
    const stillConfirmed = await repository.findOneByOrFail({ email: 'leitora@viajar.test' });
    expect(stillConfirmed.confirmedAt).not.toBeNull();
    expect(stillConfirmed.confirmTokenHash).toBe(hashToken(token));

    const gone = await request(server).get(`${API}/newsletter/unsubscribe`).query({ token }).expect(200);
    expect(gone.body.status).toBe('unsubscribed');
    const invalid = await request(server).get(`${API}/newsletter/confirm`).query({ token: 'b'.repeat(64) }).expect(400);
    expect(invalid.body.error.code).toBe('INVALID_TOKEN');
    await request(server).post(`${API}/newsletter/subscribe`).send({ email: 'não-é-email' }).expect(400);
  });
});
