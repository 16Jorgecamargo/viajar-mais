import request from 'supertest';
import { CatalogFixtures, createPartner, futureDate, seedCatalogFixtures } from './catalog.fixtures';
import { API, createTestApp, TestApp } from './test-app';

describe('Unified search for the explore page (e2e)', () => {
  let ctx: TestApp;
  let fixtures: CatalogFixtures;

  const anonymous = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await createTestApp();
    fixtures = await seedCatalogFixtures(ctx.dataSource);
    await ctx.createUser('admin@viajar.test', ['tourist', 'admin']);
    await createPartner(ctx, 'pousada@viajar.test', 'lodging');
    await createPartner(ctx, 'guia@viajar.test', 'experience');
    const admin = await ctx.login('admin@viajar.test');
    const lodging = await ctx.login('pousada@viajar.test');
    const guide = await ctx.login('guia@viajar.test');

    const stay = await lodging
      .post(`${API}/partner/accommodations`)
      .send({
        destinationId: fixtures.destinations.ilhaDoMel.id,
        categoryId: fixtures.categories.pousada.id,
        name: 'Pousada Praia de Fora',
        summary: 'Quartos a 50 metros da praia.',
        description: 'Pousada pé na areia na Praia de Fora, com café da manhã e redes na varanda.',
        address: 'Praia de Fora, Ilha do Mel',
      })
      .expect(201);
    await lodging
      .post(`${API}/partner/accommodations/${stay.body.id}/units`)
      .send({ name: 'Casal', capacity: 2, basePriceCents: 26000, quantity: 2 })
      .expect(201);
    await lodging.post(`${API}/partner/accommodations/${stay.body.id}/submit`).expect(200);
    await admin.post(`${API}/admin/accommodations/${stay.body.id}/approve`).expect(200);

    const tour = await guide
      .post(`${API}/partner/experiences`)
      .send({
        destinationId: fixtures.destinations.ilhaDoMel.id,
        categoryId: fixtures.categories.passeios.id,
        name: 'Passeio de barco pela baía',
        summary: 'Volta pela Baía de Paranaguá com parada na Gruta das Encantadas.',
        description: 'Passeio de barco de duas horas pela baía, com parada para banho e visita à Gruta das Encantadas.',
        meetingPoint: 'Trapiche de Encantadas',
        durationMinutes: 120,
        pricePerPersonCents: 7000,
        maxCapacity: 10,
      })
      .expect(201);
    await guide
      .post(`${API}/partner/experiences/${tour.body.id}/sessions/bulk`)
      .send({ from: futureDate(1), to: futureDate(7), weekdays: [0, 1, 2, 3, 4, 5, 6], times: ['10:00'] })
      .expect(201);
    await guide.post(`${API}/partner/experiences/${tour.body.id}/submit`).expect(200);
    await admin.post(`${API}/admin/experiences/${tour.body.id}/approve`).expect(200);
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('returns both lists with totals when type is all', async () => {
    const response = await anonymous().get(`${API}/search`).query({ destination: 'ilha-do-mel' }).expect(200);
    expect(response.body.type).toBe('all');
    expect(response.body.totals).toEqual({ accommodations: 1, experiences: 1 });
    expect(response.body.accommodations.data[0].slug).toBe('pousada-praia-de-fora');
    expect(response.body.experiences.data[0].slug).toBe('passeio-de-barco-pela-baia');
  });

  it('returns only the requested type', async () => {
    const stays = await anonymous().get(`${API}/search`).query({ type: 'accommodation', q: 'praia' }).expect(200);
    expect(stays.body.experiences).toBeNull();
    expect(stays.body.totals).toEqual({ accommodations: 1, experiences: 0 });
    const tours = await anonymous().get(`${API}/search`).query({ type: 'experience', region: 'litoral', maxPrice: 8000 }).expect(200);
    expect(tours.body.accommodations).toBeNull();
    expect(tours.body.experiences.meta.total).toBe(1);
  });

  it('uses the period and guests for both lists', async () => {
    const available = await anonymous()
      .get(`${API}/search`)
      .query({ checkIn: futureDate(2), checkOut: futureDate(4), guests: 2 })
      .expect(200);
    expect(available.body.totals).toEqual({ accommodations: 1, experiences: 1 });
    expect(available.body.accommodations.data[0]).toMatchObject({ fromPriceCents: 52000, stayNights: 2 });
    const tooMany = await anonymous().get(`${API}/search`).query({ guests: 11 }).expect(200);
    expect(tooMany.body.totals).toEqual({ accommodations: 0, experiences: 0 });
    const outside = await anonymous().get(`${API}/search`).query({ type: 'experience', date: futureDate(30) }).expect(200);
    expect(outside.body.totals.experiences).toBe(0);
  });

  it('validates the query', async () => {
    await anonymous().get(`${API}/search`).query({ type: 'hotel' }).expect(400);
    await anonymous().get(`${API}/search`).query({ minPrice: 500, maxPrice: 100 }).expect(400);
    await anonymous().get(`${API}/search`).query({ checkIn: futureDate(3), checkOut: futureDate(2) }).expect(400);
  });
});
