import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { CatalogFixtures, createPartner, seedCatalogFixtures, tinyPng } from './catalog.fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Catalog and geography (e2e)', () => {
  let ctx: TestApp;
  let fixtures: CatalogFixtures;
  let admin: Agent;
  let partner: Agent;

  const anonymous = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await createTestApp();
    fixtures = await seedCatalogFixtures(ctx.dataSource);
    await ctx.createUser('admin@viajar.test', ['tourist', 'admin']);
    await ctx.createUser('turista@viajar.test', ['tourist']);
    await createPartner(ctx, 'pousada@viajar.test', 'lodging');
    admin = await ctx.login('admin@viajar.test');
    partner = await ctx.login('pousada@viajar.test');
    const created = await partner
      .post(`${API}/partner/accommodations`)
      .send({
        destinationId: fixtures.destinations.morretes.id,
        categoryId: fixtures.categories.pousada.id,
        name: 'Pousada Serra do Mar',
        summary: 'Quartos com vista para a serra.',
        description: 'Pousada no centro de Morretes com vista para a Serra do Mar e café colonial incluso.',
        address: 'Rua XV de Novembro, 10, Morretes',
      })
      .expect(201);
    await partner
      .post(`${API}/partner/accommodations/${created.body.id}/units`)
      .send({ name: 'Duplo', capacity: 2, basePriceCents: 25000, quantity: 1 })
      .expect(201);
    await partner.post(`${API}/partner/accommodations/${created.body.id}/submit`).expect(200);
    await admin.post(`${API}/admin/accommodations/${created.body.id}/approve`).expect(200);
    await partner
      .post(`${API}/partner/accommodations`)
      .send({
        destinationId: fixtures.destinations.morretes.id,
        categoryId: fixtures.categories.pousada.id,
        name: 'Pousada Rascunho',
        summary: 'Ainda não publicada.',
        description: 'Este anúncio continua em rascunho e não pode aparecer nas contagens públicas.',
        address: 'Rua das Flores, 1, Morretes',
      })
      .expect(201);
  });

  afterAll(async () => {
    await ctx.close();
  });

  describe('regions', () => {
    it('lists regions with outline, color and published destination counts', async () => {
      const response = await anonymous().get(`${API}/regions`).expect(200);
      expect(response.body.data).toEqual([
        expect.objectContaining({
          code: 'litoral',
          outlinePath: 'M0 0 L10 0 L10 10 Z',
          color: '#2F6B4F',
          destinationCount: 2,
          featuredDestinationCount: 1,
        }),
        expect.objectContaining({ code: 'campos-gerais', destinationCount: 1, featuredDestinationCount: 0 }),
      ]);
      const one = await anonymous().get(`${API}/regions/campos-gerais`).expect(200);
      expect(one.body.name).toBe('Campos Gerais');
      await anonymous().get(`${API}/regions/sertao`).expect(404);
    });

    it('lets only the admin update description and color, with audit', async () => {
      const tourist = await ctx.login('turista@viajar.test');
      await tourist.patch(`${API}/admin/regions/litoral`).send({ color: '#123456' }).expect(403);
      await admin.patch(`${API}/admin/regions/litoral`).send({ color: 'azul' }).expect(400);
      await admin.patch(`${API}/admin/regions/litoral`).send({}).expect(400);
      const updated = await admin.patch(`${API}/admin/regions/litoral`).send({ color: '#1f4e79' }).expect(200);
      expect(updated.body.color).toBe('#1F4E79');
      const logs = await ctx.dataSource.getRepository(AuditLog).find({ where: { action: 'region.update' } });
      expect(logs[0]).toMatchObject({ entity: 'region', entityId: 'litoral' });
    });
  });

  describe('public destinations', () => {
    it('lists only published destinations with counts, featured first, and filters', async () => {
      const all = await anonymous().get(`${API}/destinations`).expect(200);
      expect(all.body.meta.total).toBe(3);
      expect(all.body.data[0]).toMatchObject({
        slug: 'morretes',
        isFeatured: true,
        accommodationCount: 1,
        experienceCount: 0,
        region: { code: 'litoral', name: 'Litoral' },
        category: { slug: 'cultura' },
      });
      const slugs = (body: { data: Array<{ slug: string }> }) => body.data.map((item) => item.slug);
      expect(slugs((await anonymous().get(`${API}/destinations`).query({ region: 'campos-gerais' })).body)).toEqual(['ponta-grossa']);
      expect(slugs((await anonymous().get(`${API}/destinations`).query({ q: 'paranaguá' })).body)).toEqual(['ilha-do-mel']);
      expect(slugs((await anonymous().get(`${API}/destinations`).query({ featured: 'true' })).body)).toEqual(['morretes']);
      expect(slugs((await anonymous().get(`${API}/destinations`).query({ featured: 'false' })).body)).toEqual(['ilha-do-mel', 'ponta-grossa']);
      expect(slugs((await anonymous().get(`${API}/destinations`).query({ category: 'natureza' })).body)).toEqual([
        'ilha-do-mel',
        'ponta-grossa',
      ]);
      const page = await anonymous().get(`${API}/destinations`).query({ page: 2, pageSize: 2 }).expect(200);
      expect(page.body.meta).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
      expect(page.body.data).toHaveLength(1);
      await anonymous().get(`${API}/destinations`).query({ pageSize: 80 }).expect(400);
    });

    it('serves the destination detail with POIs and top listings, and 404 for drafts', async () => {
      const detail = await anonymous().get(`${API}/destinations/morretes`).expect(200);
      expect(detail.body).toMatchObject({
        slug: 'morretes',
        status: 'published',
        pointsOfInterest: [{ name: 'Rio Nhundiaquara', kind: 'natureza', description: null }],
        topExperiences: [],
      });
      expect(detail.body.topAccommodations).toEqual([expect.objectContaining({ slug: 'pousada-serra-do-mar', fromPriceCents: 25000 })]);
      await anonymous().get(`${API}/destinations/antonina`).expect(404);
    });
  });

  describe('categories and amenities', () => {
    it('lists categories by scope and amenities publicly', async () => {
      const lodging = await anonymous().get(`${API}/categories`).query({ scope: 'accommodation' }).expect(200);
      expect(lodging.body.data.map((item: { slug: string }) => item.slug)).toEqual(['hotel', 'pousada']);
      const all = await anonymous().get(`${API}/categories`).expect(200);
      expect(all.body.data).toHaveLength(6);
      await anonymous().get(`${API}/categories`).query({ scope: 'planet' }).expect(400);
      const amenities = await anonymous().get(`${API}/amenities`).expect(200);
      expect(amenities.body.data.map((item: { name: string }) => item.name)).toEqual(['Café da manhã', 'Piscina', 'Wi-Fi']);
    });

    it('manages categories as admin with conflicts for duplicates and categories in use', async () => {
      await partner.post(`${API}/admin/categories`).send({ scope: 'experience', slug: 'mergulho', name: 'Mergulho' }).expect(403);
      const created = await admin
        .post(`${API}/admin/categories`)
        .send({ scope: 'experience', slug: 'mergulho', name: 'Mergulho', icon: 'wave' })
        .expect(201);
      expect(created.body).toMatchObject({ scope: 'experience', slug: 'mergulho', icon: 'wave' });
      await admin.post(`${API}/admin/categories`).send({ scope: 'experience', slug: 'mergulho', name: 'Outra' }).expect(409);
      await admin.post(`${API}/admin/categories`).send({ scope: 'experience', slug: 'Com Espaço', name: 'X' }).expect(400);
      const renamed = await admin.patch(`${API}/admin/categories/${created.body.id}`).send({ name: 'Mergulho livre' }).expect(200);
      expect(renamed.body.name).toBe('Mergulho livre');
      await admin.delete(`${API}/admin/categories/${created.body.id}`).expect(204);
      const inUse = await admin.delete(`${API}/admin/categories/${fixtures.categories.pousada.id}`).expect(409);
      expect(inUse.body.error.code).toBe('CONFLICT');
      await admin.delete(`${API}/admin/categories/${created.body.id}`).expect(404);
    });

    it('manages amenities as admin', async () => {
      const created = await admin.post(`${API}/admin/amenities`).send({ slug: 'estacionamento', name: 'Estacionamento' }).expect(201);
      await admin.post(`${API}/admin/amenities`).send({ slug: 'estacionamento', name: 'Outra' }).expect(409);
      const updated = await admin.patch(`${API}/admin/amenities/${created.body.id}`).send({ icon: 'car' }).expect(200);
      expect(updated.body).toMatchObject({ slug: 'estacionamento', icon: 'car' });
      await admin.delete(`${API}/admin/amenities/${created.body.id}`).expect(204);
      const logs = await ctx.dataSource.getRepository(AuditLog).find({ where: { action: 'amenity.delete' } });
      expect(logs).toHaveLength(1);
    });
  });

  describe('admin destinations', () => {
    it('creates, edits, publishes, features and manages photos and points of interest', async () => {
      await admin.post(`${API}/admin/destinations`).send({ name: 'Guaratuba', municipality: 'Guaratuba', regionCode: 'sertao' }).expect(400);
      const created = await admin
        .post(`${API}/admin/destinations`)
        .send({ name: 'Guaratuba', municipality: 'Guaratuba', regionCode: 'litoral', categoryId: fixtures.categories.natureza.id })
        .expect(201);
      const id = created.body.id;
      expect(created.body).toMatchObject({ slug: 'guaratuba', status: 'draft', isFeatured: false, photos: [], pointsOfInterest: [] });
      await admin.post(`${API}/admin/destinations`).send({ slug: 'guaratuba', name: 'Outra', municipality: 'Guaratuba', regionCode: 'litoral' }).expect(409);

      const featureDraft = await admin.post(`${API}/admin/destinations/${id}/feature`).send({ featured: true }).expect(409);
      expect(featureDraft.body.error.code).toBe('CONFLICT');
      const edited = await admin
        .patch(`${API}/admin/destinations/${id}`)
        .send({ summary: 'Baía, ferry boat e praias de mar aberto.', bestSeason: 'Verão' })
        .expect(200);
      expect(edited.body).toMatchObject({ summary: 'Baía, ferry boat e praias de mar aberto.', bestSeason: 'Verão' });
      await admin.post(`${API}/admin/destinations/${id}/publish`).expect(200);
      const featured = await admin.post(`${API}/admin/destinations/${id}/feature`).send({ featured: true }).expect(200);
      expect(featured.body).toMatchObject({ status: 'published', isFeatured: true });

      const photo = await admin
        .post(`${API}/admin/destinations/${id}/photos`)
        .attach('file', tinyPng, { filename: 'baia.png', contentType: 'image/png' })
        .expect(201);
      expect(photo.body.url).toMatch(/^\/uploads\/destinations\//);
      const point = await admin
        .post(`${API}/admin/destinations/${id}/points`)
        .send({ name: 'Morro do Cristo', kind: 'mirante', description: 'Vista da baía.' })
        .expect(201);
      await admin.post(`${API}/admin/destinations/${id}/points`).send({ name: 'morro do cristo', kind: 'mirante' }).expect(409);
      await admin.patch(`${API}/admin/destinations/${id}/points/${point.body.id}`).send({ kind: 'natureza' }).expect(200);

      const publicDetail = await anonymous().get(`${API}/destinations/guaratuba`).expect(200);
      expect(publicDetail.body.photos).toHaveLength(1);
      expect(publicDetail.body.pointsOfInterest[0]).toMatchObject({ name: 'Morro do Cristo', kind: 'natureza' });

      await admin.delete(`${API}/admin/destinations/${id}/points/${point.body.id}`).expect(204);
      await admin.patch(`${API}/admin/destinations/${id}`).send({ coverImage: photo.body.url }).expect(200);
      await admin.delete(`${API}/admin/destinations/${id}/photos/${photo.body.id}`).expect(204);
      const withoutCover = await admin.get(`${API}/admin/destinations/${id}`).expect(200);
      expect(withoutCover.body.coverImage).toBeNull();
      const unpublished = await admin.post(`${API}/admin/destinations/${id}/unpublish`).expect(200);
      expect(unpublished.body).toMatchObject({ status: 'draft', isFeatured: false });
      await anonymous().get(`${API}/destinations/guaratuba`).expect(404);

      const drafts = await admin.get(`${API}/admin/destinations`).query({ status: 'draft' }).expect(200);
      expect(drafts.body.data.map((item: { slug: string }) => item.slug)).toEqual(['antonina', 'guaratuba']);
      const logs = await ctx.dataSource.getRepository(AuditLog).find({ where: { action: 'destination.publish' } });
      expect(logs[0]).toMatchObject({ entity: 'destination', entityId: id });
    });
  });
});
