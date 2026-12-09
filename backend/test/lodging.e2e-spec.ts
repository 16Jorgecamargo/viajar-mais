import request from 'supertest';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { Availability } from '../src/modules/lodging/entities/availability.entity';
import { Notification } from '../src/modules/notifications/entities/notification.entity';
import { CatalogFixtures, createPartner, futureDate, insertReservation, seedCatalogFixtures, tinyPng } from './catalog.fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Lodging: partner management, moderation and public search (e2e)', () => {
  let ctx: TestApp;
  let fixtures: CatalogFixtures;
  let partnerA: Agent;
  let partnerB: Agent;
  let admin: Agent;
  let partnerAUserId: string;
  let touristId: string;

  const accommodationBody = () => ({
    destinationId: fixtures.destinations.morretes.id,
    categoryId: fixtures.categories.pousada.id,
    name: 'Pousada Recanto do Nhundiaquara',
    summary: 'Chalés à beira do rio com café colonial.',
    description: 'Pousada familiar a poucos minutos do centro histórico de Morretes, com chalés e café colonial.',
    address: 'Estrada das Prainhas, 120, Morretes',
    houseRules: 'Silêncio após as 22h.',
    cancellationPolicy: 'flexible',
    amenityIds: [fixtures.amenities.wifi.id],
  });

  async function publish(agent: Agent, accommodationId: string) {
    await agent.post(`${API}/partner/accommodations/${accommodationId}/submit`).expect(200);
    await admin.post(`${API}/admin/accommodations/${accommodationId}/approve`).expect(200);
  }

  beforeAll(async () => {
    ctx = await createTestApp();
    fixtures = await seedCatalogFixtures(ctx.dataSource);
    await ctx.createUser('admin@viajar.test', ['tourist', 'admin']);
    touristId = await ctx.createUser('turista@viajar.test', ['tourist']);
    partnerAUserId = (await createPartner(ctx, 'pousada-a@viajar.test', 'lodging')).userId;
    await createPartner(ctx, 'hotel-b@viajar.test', 'lodging');
    await createPartner(ctx, 'pendente@viajar.test', 'lodging', 'pending');
    await createPartner(ctx, 'guia@viajar.test', 'experience');
    admin = await ctx.login('admin@viajar.test');
    partnerA = await ctx.login('pousada-a@viajar.test');
    partnerB = await ctx.login('hotel-b@viajar.test');
  });

  afterAll(async () => {
    await ctx.close();
  });

  describe('access control', () => {
    it('answers 401 without a session', async () => {
      const response = await request(ctx.app.getHttpServer()).get(`${API}/partner/accommodations`).expect(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
    });

    it('answers 403 PARTNER_NOT_APPROVED for a tourist and for a pending partner (RN03)', async () => {
      const tourist = await ctx.login('turista@viajar.test');
      const touristResponse = await tourist.get(`${API}/partner/accommodations`).expect(403);
      expect(touristResponse.body.error.code).toBe('PARTNER_NOT_APPROVED');
      const pending = await ctx.login('pendente@viajar.test');
      const pendingResponse = await pending.post(`${API}/partner/accommodations`).send(accommodationBody()).expect(403);
      expect(pendingResponse.body.error.code).toBe('PARTNER_NOT_APPROVED');
    });

    it('answers 403 FORBIDDEN for an experience provider on lodging routes', async () => {
      const guide = await ctx.login('guia@viajar.test');
      const response = await guide.get(`${API}/partner/accommodations`).expect(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('answers 403 when a partner calls the admin moderation routes', async () => {
      await partnerA.get(`${API}/admin/listings`).expect(403);
    });
  });

  describe('Fluxo 1: register, configure, submit, approve and appear in search', () => {
    let accommodationId: string;
    let doubleId: string;

    it('validates the payload and the category scope', async () => {
      const invalid = await partnerA.post(`${API}/partner/accommodations`).send({ name: 'x' }).expect(400);
      expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
      const wrongScope = await partnerA
        .post(`${API}/partner/accommodations`)
        .send({ ...accommodationBody(), categoryId: fixtures.categories.passeios.id })
        .expect(400);
      expect(wrongScope.body.error.details).toEqual([{ field: 'categoryId', message: 'Categoria inválida' }]);
    });

    it('creates a draft that is not public yet', async () => {
      const created = await partnerA.post(`${API}/partner/accommodations`).send(accommodationBody()).expect(201);
      accommodationId = created.body.id;
      expect(created.body).toMatchObject({
        slug: 'pousada-recanto-do-nhundiaquara',
        status: 'draft',
        minPriceCents: null,
        checkInTime: '14:00',
        destination: { slug: 'morretes' },
        region: { code: 'litoral' },
        amenities: [{ slug: 'wi-fi' }],
        units: [],
      });
      await request(ctx.app.getHttpServer()).get(`${API}/accommodations/${created.body.slug}`).expect(404);
      const mine = await partnerA.get(`${API}/partner/accommodations`).expect(200);
      expect(mine.body.meta.total).toBe(1);
      expect(mine.body.data[0]).toMatchObject({ id: accommodationId, status: 'draft', unitCount: 0 });
    });

    it('refuses submission without an active unit', async () => {
      const response = await partnerA.post(`${API}/partner/accommodations/${accommodationId}/submit`).expect(409);
      expect(response.body.error.code).toBe('LISTING_NOT_EDITABLE');
    });

    it('creates units with 365 days of availability and recomputes the minimum price', async () => {
      const double = await partnerA
        .post(`${API}/partner/accommodations/${accommodationId}/units`)
        .send({ name: 'Chalé Duplo', capacity: 2, basePriceCents: 30000, quantity: 2, bedSetup: '1 cama de casal' })
        .expect(201);
      doubleId = double.body.id;
      expect(double.body).toMatchObject({ capacity: 2, quantity: 2, active: true });
      await partnerA
        .post(`${API}/partner/accommodations/${accommodationId}/units`)
        .send({ name: 'Chalé Família', capacity: 5, basePriceCents: 52000, quantity: 1 })
        .expect(201);
      const duplicate = await partnerA
        .post(`${API}/partner/accommodations/${accommodationId}/units`)
        .send({ name: 'chalé duplo', capacity: 2, basePriceCents: 1000, quantity: 1 })
        .expect(409);
      expect(duplicate.body.error.code).toBe('CONFLICT');
      const rows = await ctx.dataSource.getRepository(Availability).find({ where: { unitId: doubleId } });
      expect(rows).toHaveLength(365);
      expect(rows.every((row) => row.totalUnits === 2 && row.reservedUnits === 0 && !row.closed)).toBe(true);
      const detail = await partnerA.get(`${API}/partner/accommodations/${accommodationId}`).expect(200);
      expect(detail.body.minPriceCents).toBe(30000);
      expect(detail.body.units.map((unit: { name: string }) => unit.name)).toEqual(['Chalé Duplo', 'Chalé Família']);
    });

    it('uploads, lists, orders and validates photos', async () => {
      const first = await partnerA
        .post(`${API}/partner/accommodations/${accommodationId}/photos`)
        .field('alt', 'Chalé à beira do rio')
        .attach('file', tinyPng, { filename: 'chale.png', contentType: 'image/png' })
        .expect(201);
      expect(first.body.url).toMatch(/^\/uploads\/accommodations\/[0-9a-f-]+\.png$/);
      expect(first.body.alt).toBe('Chalé à beira do rio');
      const second = await partnerA
        .post(`${API}/partner/accommodations/${accommodationId}/photos`)
        .attach('file', tinyPng, { filename: 'cafe.png', contentType: 'image/png' })
        .expect(201);
      const fake = await partnerA
        .post(`${API}/partner/accommodations/${accommodationId}/photos`)
        .attach('file', Buffer.from('not an image'), { filename: 'fake.png', contentType: 'image/png' })
        .expect(400);
      expect(fake.body.error.code).toBe('UPLOAD_INVALID');
      const ordered = await partnerA
        .patch(`${API}/partner/accommodations/${accommodationId}/photos/order`)
        .send({ photoIds: [second.body.id, first.body.id] })
        .expect(200);
      expect(ordered.body.data.map((photo: { id: string }) => photo.id)).toEqual([second.body.id, first.body.id]);
      await partnerA
        .patch(`${API}/partner/accommodations/${accommodationId}/photos/order`)
        .send({ photoIds: [first.body.id] })
        .expect(400);
      await partnerA.delete(`${API}/partner/accommodations/${accommodationId}/photos/${second.body.id}`).expect(204);
      const photos = await partnerA.get(`${API}/partner/accommodations/${accommodationId}/photos`).expect(200);
      expect(photos.body.data).toHaveLength(1);
    });

    it('replaces the amenities', async () => {
      const response = await partnerA
        .put(`${API}/partner/accommodations/${accommodationId}/amenities`)
        .send({ amenityIds: [fixtures.amenities.wifi.id, fixtures.amenities.piscina.id] })
        .expect(200);
      expect(response.body.amenities.map((amenity: { slug: string }) => amenity.slug)).toEqual(['piscina', 'wi-fi']);
    });

    it('submits for review, appears first in the admin queue and gets approved with notification and audit', async () => {
      const submitted = await partnerA.post(`${API}/partner/accommodations/${accommodationId}/submit`).expect(200);
      expect(submitted.body.status).toBe('pending_review');
      await partnerA.post(`${API}/partner/accommodations/${accommodationId}/submit`).expect(409);

      const queue = await admin.get(`${API}/admin/listings`).query({ status: 'pending_review' }).expect(200);
      expect(queue.body.data[0]).toMatchObject({ id: accommodationId, type: 'accommodation', status: 'pending_review' });
      const review = await admin.get(`${API}/admin/accommodations/${accommodationId}`).expect(200);
      expect(review.body.units).toHaveLength(2);

      const approved = await admin.post(`${API}/admin/accommodations/${accommodationId}/approve`).expect(200);
      expect(approved.body.status).toBe('published');
      await admin.post(`${API}/admin/accommodations/${accommodationId}/approve`).expect(409);

      const notifications = await ctx.dataSource
        .getRepository(Notification)
        .find({ where: { userId: partnerAUserId, type: 'listing_approved' } });
      expect(notifications).toHaveLength(1);
      const logs = await ctx.dataSource.getRepository(AuditLog).find({ where: { action: 'accommodation.approve' } });
      expect(logs).toHaveLength(1);
      expect(logs[0].entityId).toBe(accommodationId);

      const list = await request(ctx.app.getHttpServer()).get(`${API}/accommodations`).expect(200);
      expect(list.body.data).toHaveLength(1);
      expect(list.body.data[0]).toMatchObject({
        id: accommodationId,
        slug: 'pousada-recanto-do-nhundiaquara',
        destination: { slug: 'morretes', name: 'Morretes' },
        region: { code: 'litoral', name: 'Litoral' },
        category: { slug: 'pousada' },
        fromPriceCents: 30000,
        stayNights: null,
        ratingAvg: 0,
      });
      expect(list.body.data[0].coverPhoto.url).toMatch(/^\/uploads\/accommodations\//);
      expect(list.body.data[0].amenities.map((amenity: { slug: string }) => amenity.slug)).toEqual(['piscina', 'wi-fi']);
    });

    it('keeps the listing published after a partner edit', async () => {
      const updated = await partnerA
        .patch(`${API}/partner/accommodations/${accommodationId}`)
        .send({ summary: 'Chalés à beira do rio com café colonial e barreado.' })
        .expect(200);
      expect(updated.body).toMatchObject({ status: 'published', slug: 'pousada-recanto-do-nhundiaquara' });
    });

    it('serves the public detail with stay quotes per unit', async () => {
      const checkIn = futureDate(10);
      const checkOut = futureDate(12);
      const response = await request(ctx.app.getHttpServer())
        .get(`${API}/accommodations/pousada-recanto-do-nhundiaquara`)
        .query({ checkIn, checkOut, guests: 3 })
        .expect(200);
      expect(response.body).toMatchObject({
        partner: { tradeName: 'Parceiro pousada-a' },
        cancellationPolicy: 'flexible',
        rating: { average: 0, count: 0 },
        fromPriceCents: 30000,
      });
      const [double, family] = response.body.units;
      expect(double.stay).toEqual({ available: false, nights: 2, availableUnits: 2, totalCents: 60000, fitsGuests: false });
      expect(family.stay).toEqual({ available: true, nights: 2, availableUnits: 1, totalCents: 104000, fitsGuests: true });
      const withoutDates = await request(ctx.app.getHttpServer()).get(`${API}/accommodations/pousada-recanto-do-nhundiaquara`).expect(200);
      expect(withoutDates.body.units[0].stay).toBeNull();
      await request(ctx.app.getHttpServer())
        .get(`${API}/accommodations/pousada-recanto-do-nhundiaquara`)
        .query({ checkIn })
        .expect(400);
    });

    it('updates price and closing by range and exposes it in the calendar', async () => {
      const from = futureDate(20);
      const to = futureDate(21);
      const priced = await partnerA.put(`${API}/partner/units/${doubleId}/availability`).send({ from, to, priceCents: 45000 }).expect(200);
      expect(priced.body.updatedDays).toBe(2);
      await partnerA.put(`${API}/partner/units/${doubleId}/availability`).send({ from: to, to, closed: true }).expect(200);
      await partnerA.put(`${API}/partner/units/${doubleId}/availability`).send({ from, to }).expect(400);
      const past = await partnerA
        .put(`${API}/partner/units/${doubleId}/availability`)
        .send({ from: futureDate(-2), to: futureDate(1), closed: true })
        .expect(400);
      expect(past.body.error.code).toBe('INVALID_DATE_RANGE');
      await partnerA
        .put(`${API}/partner/units/${doubleId}/availability`)
        .send({ from, to: futureDate(400), closed: true })
        .expect(400);

      const calendar = await request(ctx.app.getHttpServer())
        .get(`${API}/accommodations/pousada-recanto-do-nhundiaquara/availability`)
        .query({ unitId: doubleId, from: futureDate(19), to })
        .expect(200);
      expect(calendar.body.days).toEqual([
        { date: futureDate(19), availableUnits: 2, totalUnits: 2, reservedUnits: 0, priceCents: 30000, customPrice: false, closed: false },
        { date: from, availableUnits: 2, totalUnits: 2, reservedUnits: 0, priceCents: 45000, customPrice: true, closed: false },
        { date: to, availableUnits: 0, totalUnits: 2, reservedUnits: 0, priceCents: 45000, customPrice: true, closed: true },
      ]);
      const partnerCalendar = await partnerA
        .get(`${API}/partner/units/${doubleId}/availability`)
        .query({ from, to: from })
        .expect(200);
      expect(partnerCalendar.body.days[0].priceCents).toBe(45000);

      const quote = await request(ctx.app.getHttpServer())
        .get(`${API}/accommodations/pousada-recanto-do-nhundiaquara`)
        .query({ checkIn: futureDate(19), checkOut: futureDate(21) })
        .expect(200);
      expect(quote.body.units[0].stay).toMatchObject({ available: true, totalCents: 75000 });
    });

    it('refuses a quantity below the reserved units with 409 and keeps the calendar intact', async () => {
      const date = futureDate(30);
      await ctx.dataSource.getRepository(Availability).update({ unitId: doubleId, date }, { reservedUnits: 2 });
      const response = await partnerA
        .patch(`${API}/partner/accommodations/${accommodationId}/units/${doubleId}`)
        .send({ quantity: 1 })
        .expect(409);
      expect(response.body.error.code).toBe('CONFLICT');
      const rows = await ctx.dataSource.getRepository(Availability).find({ where: { unitId: doubleId } });
      expect(rows.every((row) => row.totalUnits === 2)).toBe(true);
      const unit = await partnerA.get(`${API}/partner/accommodations/${accommodationId}/units/${doubleId}`).expect(200);
      expect(unit.body.quantity).toBe(2);

      const grown = await partnerA
        .patch(`${API}/partner/accommodations/${accommodationId}/units/${doubleId}`)
        .send({ quantity: 3, basePriceCents: 28000 })
        .expect(200);
      expect(grown.body).toMatchObject({ quantity: 3, basePriceCents: 28000 });
      const updatedRows = await ctx.dataSource.getRepository(Availability).find({ where: { unitId: doubleId } });
      expect(updatedRows.every((row) => row.totalUnits === 3)).toBe(true);
      const detail = await partnerA.get(`${API}/partner/accommodations/${accommodationId}`).expect(200);
      expect(detail.body.minPriceCents).toBe(28000);

      const removeBlocked = await partnerA.delete(`${API}/partner/accommodations/${accommodationId}/units/${doubleId}`).expect(409);
      expect(removeBlocked.body.error.code).toBe('CONFLICT');
      await ctx.dataSource.getRepository(Availability).update({ unitId: doubleId, date }, { reservedUnits: 0 });
    });

    it('hides the resource from another partner with 404', async () => {
      await partnerB.get(`${API}/partner/accommodations/${accommodationId}`).expect(404);
      await partnerB.patch(`${API}/partner/accommodations/${accommodationId}`).send({ name: 'Invasão' }).expect(404);
      await partnerB.delete(`${API}/partner/accommodations/${accommodationId}`).expect(404);
      await partnerB.post(`${API}/partner/accommodations/${accommodationId}/submit`).expect(404);
      await partnerB.get(`${API}/partner/accommodations/${accommodationId}/units`).expect(404);
      await partnerB
        .patch(`${API}/partner/accommodations/${accommodationId}/units/${doubleId}`)
        .send({ quantity: 9 })
        .expect(404);
      await partnerB
        .put(`${API}/partner/units/${doubleId}/availability`)
        .send({ from: futureDate(5), to: futureDate(6), closed: true })
        .expect(404);
      await partnerB
        .post(`${API}/partner/accommodations/${accommodationId}/photos`)
        .attach('file', tinyPng, { filename: 'x.png', contentType: 'image/png' })
        .expect(404);
      const mine = await partnerB.get(`${API}/partner/accommodations`).expect(200);
      expect(mine.body.meta.total).toBe(0);
    });

    it('blocks deletion while there are future active reservations', async () => {
      const reservation = await insertReservation(ctx, {
        userId: touristId,
        kind: 'lodging',
        accommodationId,
        unitId: doubleId,
        status: 'confirmed',
        checkIn: futureDate(40),
        checkOut: futureDate(42),
        quantity: 1,
      });
      const response = await partnerA.delete(`${API}/partner/accommodations/${accommodationId}`).expect(409);
      expect(response.body.error.code).toBe('CONFLICT');
      await ctx.dataSource.query(`UPDATE reservation SET status = 'cancelled' WHERE id = ?`, [reservation.id]);
    });
  });

  describe('public filters, sorting and pagination', () => {
    let hotelId: string;

    beforeAll(async () => {
      const hotel = await partnerB
        .post(`${API}/partner/accommodations`)
        .send({
          destinationId: fixtures.destinations.pontaGrossa.id,
          categoryId: fixtures.categories.hotel.id,
          name: 'Hotel Vila Velha',
          summary: 'Hotel com piscina perto dos arenitos.',
          description: 'Hotel confortável a dez minutos do Parque Estadual de Vila Velha, com piscina aquecida.',
          address: 'Av. Visconde de Mauá, 500, Ponta Grossa',
          amenityIds: [fixtures.amenities.piscina.id, fixtures.amenities.cafe.id],
        })
        .expect(201);
      hotelId = hotel.body.id;
      await partnerB
        .post(`${API}/partner/accommodations/${hotelId}/units`)
        .send({ name: 'Standard', capacity: 2, basePriceCents: 18000, quantity: 1 })
        .expect(201);
      await publish(partnerB, hotelId);
      await ctx.dataSource.query('UPDATE accommodation SET rating_avg = 4.8, rating_count = 12, booking_count = 3 WHERE id = ?', [hotelId]);
    });

    const list = (query: Record<string, unknown>) =>
      request(ctx.app.getHttpServer()).get(`${API}/accommodations`).query(query).expect(200);
    const slugs = (body: { data: Array<{ slug: string }> }) => body.data.map((item) => item.slug);

    it('filters by destination, region, text and category', async () => {
      expect(slugs((await list({ destination: 'ponta-grossa' })).body)).toEqual(['hotel-vila-velha']);
      expect(slugs((await list({ region: 'litoral' })).body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      expect(slugs((await list({ q: 'morretes' })).body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      expect(slugs((await list({ q: 'vila' })).body)).toEqual(['hotel-vila-velha']);
      expect(slugs((await list({ category: 'hotel' })).body)).toEqual(['hotel-vila-velha']);
      expect((await list({ destination: 'antonina' })).body.meta.total).toBe(0);
    });

    it('filters by price range, rating, guests and amenities', async () => {
      expect(slugs((await list({ maxPrice: 20000 })).body)).toEqual(['hotel-vila-velha']);
      expect(slugs((await list({ minPrice: 25000 })).body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      expect(slugs((await list({ minRating: 4.5 })).body)).toEqual(['hotel-vila-velha']);
      const guests = await list({ guests: 4 });
      expect(slugs(guests.body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      expect(guests.body.data[0].fromPriceCents).toBe(52000);
      expect(slugs((await list({ amenities: ['piscina', 'wi-fi'] })).body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      expect(slugs((await list({ amenities: 'piscina,cafe-da-manha' })).body)).toEqual(['hotel-vila-velha']);
      expect((await list({ amenities: 'piscina' })).body.meta.total).toBe(2);
    });

    it('filters by period: only listings with a unit free every night, priced for the stay', async () => {
      const checkIn = futureDate(50);
      const checkOut = futureDate(52);
      const both = await list({ checkIn, checkOut, sort: 'price_asc' });
      expect(slugs(both.body)).toEqual(['hotel-vila-velha', 'pousada-recanto-do-nhundiaquara']);
      expect(both.body.data[0]).toMatchObject({ fromPriceCents: 36000, stayNights: 2 });
      expect(both.body.data[1]).toMatchObject({ fromPriceCents: 56000, stayNights: 2 });

      await partnerB
        .put(`${API}/partner/units/${(await partnerB.get(`${API}/partner/accommodations/${hotelId}/units`)).body.data[0].id}/availability`)
        .send({ from: futureDate(51), to: futureDate(51), closed: true })
        .expect(200);
      expect(slugs((await list({ checkIn, checkOut })).body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      expect(slugs((await list({ checkIn: futureDate(52), checkOut: futureDate(53) })).body)).toContain('hotel-vila-velha');

      const soldOut = futureDate(60);
      const pousadaId = (await partnerA.get(`${API}/partner/accommodations`).expect(200)).body.data[0].id;
      const units = (await partnerA.get(`${API}/partner/accommodations/${pousadaId}/units`).expect(200)).body.data as Array<{
        id: string;
        quantity: number;
      }>;
      for (const unit of units) {
        await ctx.dataSource.getRepository(Availability).update({ unitId: unit.id, date: soldOut }, { reservedUnits: unit.quantity });
      }
      expect(slugs((await list({ checkIn: soldOut, checkOut: futureDate(61) })).body)).toEqual(['hotel-vila-velha']);
      const guests = await list({ checkIn: futureDate(70), checkOut: futureDate(71), guests: 2, sort: 'price_desc' });
      expect(slugs(guests.body)).toEqual(['pousada-recanto-do-nhundiaquara', 'hotel-vila-velha']);
      const status = await request(ctx.app.getHttpServer()).get(`${API}/accommodations`).query({ checkIn: futureDate(5) }).expect(400);
      expect(status.body.error.code).toBe('VALIDATION_FAILED');
    });

    it('sorts by price, rating and popularity and paginates', async () => {
      expect(slugs((await list({ sort: 'price_asc' })).body)).toEqual(['hotel-vila-velha', 'pousada-recanto-do-nhundiaquara']);
      expect(slugs((await list({ sort: 'price_desc' })).body)).toEqual(['pousada-recanto-do-nhundiaquara', 'hotel-vila-velha']);
      expect(slugs((await list({ sort: 'rating' })).body)[0]).toBe('hotel-vila-velha');
      expect(slugs((await list({ sort: 'popularity' })).body)[0]).toBe('hotel-vila-velha');
      const second = await list({ sort: 'price_asc', page: 2, pageSize: 1 });
      expect(second.body.meta).toEqual({ page: 2, pageSize: 1, total: 2, totalPages: 2 });
      expect(slugs(second.body)).toEqual(['pousada-recanto-do-nhundiaquara']);
      await request(ctx.app.getHttpServer()).get(`${API}/accommodations`).query({ sort: 'cheapest' }).expect(400);
    });

    it('rejects, lets the partner resubmit, suspends and reinstates', async () => {
      const draft = await partnerB
        .post(`${API}/partner/accommodations`)
        .send({
          destinationId: fixtures.destinations.ilhaDoMel.id,
          categoryId: fixtures.categories.pousada.id,
          name: 'Pousada do Farol',
          summary: 'Quartos simples perto do Farol das Conchas.',
          description: 'Pousada simples em Nova Brasília, a dez minutos a pé do Farol das Conchas e da Praia Grande.',
          address: 'Nova Brasília, Ilha do Mel',
        })
        .expect(201);
      await partnerB
        .post(`${API}/partner/accommodations/${draft.body.id}/units`)
        .send({ name: 'Quarto Casal', capacity: 2, basePriceCents: 22000, quantity: 2 })
        .expect(201);
      await partnerB.post(`${API}/partner/accommodations/${draft.body.id}/submit`).expect(200);
      await admin.post(`${API}/admin/accommodations/${draft.body.id}/reject`).send({ reason: 'x' }).expect(400);
      const rejected = await admin
        .post(`${API}/admin/accommodations/${draft.body.id}/reject`)
        .send({ reason: 'As fotos não mostram os quartos.' })
        .expect(200);
      expect(rejected.body).toMatchObject({ status: 'rejected', rejectionReason: 'As fotos não mostram os quartos.' });
      const resubmitted = await partnerB.post(`${API}/partner/accommodations/${draft.body.id}/submit`).expect(200);
      expect(resubmitted.body).toMatchObject({ status: 'pending_review', rejectionReason: null });
      await admin.post(`${API}/admin/accommodations/${draft.body.id}/approve`).expect(200);

      await admin.post(`${API}/admin/accommodations/${hotelId}/suspend`).send({ reason: 'Denúncias de hóspedes.' }).expect(200);
      expect(slugs((await list({})).body)).not.toContain('hotel-vila-velha');
      await request(ctx.app.getHttpServer()).get(`${API}/accommodations/hotel-vila-velha`).expect(404);
      await admin.post(`${API}/admin/accommodations/${hotelId}/reinstate`).expect(200);
      expect(slugs((await list({})).body)).toContain('hotel-vila-velha');
      const silent = await admin.post(`${API}/admin/accommodations/${hotelId}/suspend`).send({ reason: '   ' }).expect(200);
      expect(silent.body).toMatchObject({ status: 'suspended', rejectionReason: null });
      await admin.post(`${API}/admin/accommodations/${hotelId}/reinstate`).expect(200);

      const all = await admin.get(`${API}/admin/listings`).query({ type: 'accommodation' }).expect(200);
      expect(all.body.meta.total).toBe(3);
    });

    it('soft-deletes a listing without reservations and removes it from search', async () => {
      const farol = (await partnerB.get(`${API}/partner/accommodations`).expect(200)).body.data.find(
        (item: { slug: string }) => item.slug === 'pousada-do-farol',
      );
      await partnerB.delete(`${API}/partner/accommodations/${farol.id}`).expect(204);
      await partnerB.get(`${API}/partner/accommodations/${farol.id}`).expect(404);
      await request(ctx.app.getHttpServer()).get(`${API}/accommodations/pousada-do-farol`).expect(404);
      expect(slugs((await list({})).body)).not.toContain('pousada-do-farol');
    });
  });
});
