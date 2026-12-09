import request from 'supertest';
import { UserInterest } from '../src/modules/users/entities/user-interest.entity';
import { CatalogBase, createExperience, createPartner, createReservation, createStay, seedCatalogBase } from './dashboard.fixtures';
import { API, createTestApp, TestApp } from './test-app';

describe('Recommendations (e2e)', () => {
  let ctx: TestApp;
  let base: CatalogBase;
  let trailId: string;
  let popularId: string;
  let bookedId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    const touristId = await ctx.createUser('rec-turista@viajar.test', ['tourist']);
    const ownerId = await ctx.createUser('rec-dono@viajar.test', ['tourist', 'experience_provider']);
    base = await seedCatalogBase(ctx.dataSource);
    const partner = await createPartner(ctx.dataSource, ownerId, 'experience', 'Aventuras PR');
    const outdoorCategory = await ctx.dataSource.query(
      `INSERT INTO "category" ("id", "scope", "slug", "name") VALUES ('0b6c1d6e-2f43-4c55-9a77-1a2b3c4d5e6f', 'experience', 'gastronomia', 'Gastronomia') RETURNING "id"`,
    );
    const popular = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.otherDestination.id,
      categoryId: outdoorCategory[0].id,
      name: 'Barreado em Morretes',
      bookingCount: 40,
      ratingAvg: 4.9,
      ratingCount: 20,
    });
    const trail = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.otherDestination.id,
      categoryId: base.trailCategory.id,
      name: 'Trilha do Marumbi',
      bookingCount: 2,
    });
    const booked = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.trailCategory.id,
      name: 'Trilha do Guartelá',
      bookingCount: 5,
    });
    await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Pousada Guartelá',
    });
    popularId = popular.experience.id;
    trailId = trail.experience.id;
    bookedId = booked.experience.id;
    await ctx.dataSource.getRepository(UserInterest).save({ userId: touristId, categoryId: base.trailCategory.id });
    await createReservation(ctx.dataSource, { userId: touristId, experience: booked, status: 'completed', totalCents: 24000 });
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('returns popular and top-rated items for anonymous visitors', async () => {
    const response = await request(ctx.app.getHttpServer())
      .get(`${API}/recommendations`)
      .query({ type: 'experience', limit: 3 })
      .expect(200);
    expect(response.body.personalized).toBe(false);
    expect(response.body.data[0]).toMatchObject({ id: popularId, reason: 'Popular na região Litoral', score: 0 });
    expect(response.body.data).toHaveLength(3);
  });

  it('scores by interests, history and region, and puts already booked items last', async () => {
    const tourist = await ctx.login('rec-turista@viajar.test');
    const response = await tourist.get(`${API}/recommendations`).query({ type: 'experience' }).expect(200);
    expect(response.body.personalized).toBe(true);
    expect(response.body.data.map((item: { id: string }) => item.id)).toEqual([trailId, popularId, bookedId]);
    expect(response.body.data[0]).toMatchObject({ reason: 'Porque você curte trilhas', score: 5 });
  });

  it('recommends destinations and validates the type', async () => {
    const tourist = await ctx.login('rec-turista@viajar.test');
    const destinations = await tourist.get(`${API}/recommendations`).query({ type: 'destination' }).expect(200);
    expect(destinations.body.data.map((item: { slug: string }) => item.slug)).toEqual(['morretes', 'tibagi']);
    await tourist.get(`${API}/recommendations`).query({ type: 'planet' }).expect(400);
  });
});
