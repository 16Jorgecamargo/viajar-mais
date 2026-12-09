import request from 'supertest';
import { Reservation } from '../src/modules/reservations/entities/reservation.entity';
import { createExperience, createPartner, createStay, seedCatalogBase, StayFixture, ExperienceFixture } from './dashboard.fixtures';
import { API, createTestApp, TestApp } from './test-app';

describe('Favorites (e2e)', () => {
  let ctx: TestApp;
  let stay: StayFixture;
  let draftStay: StayFixture;
  let experience: ExperienceFixture;

  beforeAll(async () => {
    ctx = await createTestApp();
    await ctx.createUser('fav-turista@viajar.test', ['tourist']);
    await ctx.createUser('fav-outro@viajar.test', ['tourist']);
    const ownerId = await ctx.createUser('fav-dono@viajar.test', ['tourist', 'lodging_owner']);
    const base = await seedCatalogBase(ctx.dataSource);
    const partner = await createPartner(ctx.dataSource, ownerId, 'lodging', 'Pousada Teste');
    stay = await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Pousada do Cânion',
      ratingAvg: 4.7,
      ratingCount: 3,
      priceCents: 42000,
    });
    draftStay = await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Rascunho',
      status: 'draft',
    });
    experience = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.trailCategory.id,
      name: 'Trilha do Guartelá',
    });
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('answers 401 without a session', async () => {
    const response = await request(ctx.app.getHttpServer()).get(`${API}/favorites`).expect(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('adds favorites idempotently and never creates a reservation (RN15)', async () => {
    const tourist = await ctx.login('fav-turista@viajar.test');
    const first = await tourist.post(`${API}/favorites`).send({ target: 'accommodation', id: stay.accommodation.id }).expect(201);
    const second = await tourist.post(`${API}/favorites`).send({ target: 'accommodation', id: stay.accommodation.id }).expect(201);
    expect(second.body.id).toBe(first.body.id);
    expect(first.body.card).toMatchObject({
      target: 'accommodation',
      name: 'Pousada do Cânion',
      fromPriceCents: 42000,
      coverImage: expect.stringContaining('/uploads/'),
      destination: { name: 'Tibagi', regionName: 'Campos Gerais' },
      available: true,
    });
    await tourist.post(`${API}/favorites`).send({ target: 'experience', id: experience.experience.id }).expect(201);

    const list = await tourist.get(`${API}/favorites`).expect(200);
    expect(list.body.meta.total).toBe(2);
    const onlyStays = await tourist.get(`${API}/favorites`).query({ target: 'accommodation' }).expect(200);
    expect(onlyStays.body.data).toHaveLength(1);

    const ids = await tourist.get(`${API}/favorites/ids`).expect(200);
    expect(ids.body).toEqual({ accommodationIds: [stay.accommodation.id], experienceIds: [experience.experience.id] });

    expect(await ctx.dataSource.getRepository(Reservation).count()).toBe(0);
  });

  it('keeps favorites private to each user', async () => {
    const other = await ctx.login('fav-outro@viajar.test');
    const ids = await other.get(`${API}/favorites/ids`).expect(200);
    expect(ids.body).toEqual({ accommodationIds: [], experienceIds: [] });
  });

  it('answers 404 for unknown or unpublished listings and 400 for an invalid target', async () => {
    const tourist = await ctx.login('fav-turista@viajar.test');
    const draft = await tourist.post(`${API}/favorites`).send({ target: 'accommodation', id: draftStay.accommodation.id }).expect(404);
    expect(draft.body.error).toEqual({ code: 'NOT_FOUND', message: 'Hospedagem não encontrada.' });
    await tourist
      .post(`${API}/favorites`)
      .send({ target: 'experience', id: '7c9e6679-7425-40de-944b-e07fc1f90ae7' })
      .expect(404);
    const invalid = await tourist.post(`${API}/favorites`).send({ target: 'destination', id: stay.accommodation.id }).expect(400);
    expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('removes a favorite idempotently', async () => {
    const tourist = await ctx.login('fav-turista@viajar.test');
    await tourist.delete(`${API}/favorites/accommodation/${stay.accommodation.id}`).expect(204);
    await tourist.delete(`${API}/favorites/accommodation/${stay.accommodation.id}`).expect(204);
    const ids = await tourist.get(`${API}/favorites/ids`).expect(200);
    expect(ids.body.accommodationIds).toEqual([]);
    expect(ids.body.experienceIds).toEqual([experience.experience.id]);
  });
});
