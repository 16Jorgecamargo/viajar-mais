import request from 'supertest';
import { Reservation } from '../src/modules/reservations/entities/reservation.entity';
import {
  CatalogBase,
  createExperience,
  createPartner,
  createReservation,
  createStay,
  ExperienceFixture,
  isoDay,
  seedCatalogBase,
  StayFixture,
} from './dashboard.fixtures';
import { API, createTestApp, TestApp } from './test-app';

describe('Itineraries (e2e)', () => {
  let ctx: TestApp;
  let base: CatalogBase;
  let stay: StayFixture;
  let experience: ExperienceFixture;
  let myStayReservation: Reservation;
  let othersReservation: Reservation;

  beforeAll(async () => {
    ctx = await createTestApp();
    const touristId = await ctx.createUser('rot-turista@viajar.test', ['tourist']);
    const otherId = await ctx.createUser('rot-outra@viajar.test', ['tourist']);
    const ownerId = await ctx.createUser('rot-dono@viajar.test', ['tourist', 'lodging_owner']);
    base = await seedCatalogBase(ctx.dataSource);
    const partner = await createPartner(ctx.dataSource, ownerId, 'lodging', 'Hospedagens do Guartelá');
    stay = await createStay(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.stayCategory.id,
      name: 'Chalé do Cânion',
      priceCents: 50000,
    });
    experience = await createExperience(ctx.dataSource, {
      partnerId: partner.id,
      destinationId: base.destination.id,
      categoryId: base.trailCategory.id,
      name: 'Rapel na cachoeira',
      priceCents: 15000,
    });
    myStayReservation = await createReservation(ctx.dataSource, {
      userId: touristId,
      stay,
      status: 'confirmed',
      totalCents: 100000,
    });
    othersReservation = await createReservation(ctx.dataSource, {
      userId: otherId,
      stay,
      status: 'confirmed',
      totalCents: 100000,
    });
  });

  afterAll(async () => {
    await ctx.close();
  });

  const start = isoDay(20);
  const end = isoDay(22);

  it('answers 401 without a session and 400 for an invalid period', async () => {
    await request(ctx.app.getHttpServer()).get(`${API}/itineraries`).expect(401);
    const tourist = await ctx.login('rot-turista@viajar.test');
    const invalid = await tourist
      .post(`${API}/itineraries`)
      .send({ title: 'Volta antes da ida', startDate: end, endDate: start })
      .expect(400);
    expect(invalid.body.error.details).toEqual([
      { field: 'endDate', message: 'A volta precisa ser no mesmo dia ou depois da ida' },
    ]);
  });

  it('runs the full itinerary flow: CRUD, items, reorder across days, linked reservations and summary', async () => {
    const tourist = await ctx.login('rot-turista@viajar.test');
    const reservationsBefore = await ctx.dataSource.getRepository(Reservation).count();

    const created = await tourist
      .post(`${API}/itineraries`)
      .send({ title: 'Feriado nos Campos Gerais', destinationId: base.destination.id, startDate: start, endDate: end })
      .expect(201);
    expect(created.body).toMatchObject({ visibility: 'private', destination: { slug: 'tibagi' } });
    expect(created.body.slug).toMatch(/^feriado-nos-campos-gerais-[a-f0-9]{6}$/);
    expect(created.body.days.map((day: { dayNumber: number; date: string }) => [day.dayNumber, day.date])).toEqual([
      [1, start],
      [2, isoDay(21)],
      [3, end],
    ]);
    const id = created.body.id as string;
    const [day1, day2, day3] = created.body.days as { id: string }[];

    const stayItem = await tourist
      .post(`${API}/itineraries/${id}/days/${day1.id}/items`)
      .send({ kind: 'accommodation', targetId: stay.accommodation.id, startTime: '14:00' })
      .expect(201);
    expect(stayItem.body).toMatchObject({ position: 0, kind: 'accommodation', target: { name: 'Chalé do Cânion' }, reservation: null });
    const experienceItem = await tourist
      .post(`${API}/itineraries/${id}/days/${day1.id}/items`)
      .send({ kind: 'experience', targetId: experience.experience.id, startTime: '09:00', endTime: '12:00' })
      .expect(201);
    expect(experienceItem.body.position).toBe(1);
    const noteItem = await tourist
      .post(`${API}/itineraries/${id}/days/${day2.id}/items`)
      .send({ kind: 'note', note: 'Levar capa de chuva' })
      .expect(201);
    await tourist
      .post(`${API}/itineraries/${id}/days/${day2.id}/items`)
      .send({ kind: 'note' })
      .expect(400);

    expect(await ctx.dataSource.getRepository(Reservation).count()).toBe(reservationsBefore);

    const reordered = await tourist
      .patch(`${API}/itineraries/${id}/items/reorder`)
      .send({ items: [{ id: experienceItem.body.id, dayId: day2.id, position: 0 }] })
      .expect(200);
    const itemsOf = (dayIndex: number) =>
      (reordered.body.days[dayIndex].items as { id: string; position: number }[]).map((item) => [item.id, item.position]);
    expect(itemsOf(0)).toEqual([[stayItem.body.id, 0]]);
    expect(itemsOf(1)).toEqual([
      [experienceItem.body.id, 0],
      [noteItem.body.id, 1],
    ]);

    const foreign = await tourist
      .patch(`${API}/itineraries/${id}/days/${day1.id}/items/${stayItem.body.id}`)
      .send({ reservationId: othersReservation.id })
      .expect(404);
    expect(foreign.body.error).toEqual({ code: 'NOT_FOUND', message: 'Reserva não encontrada.' });
    await tourist
      .post(`${API}/itineraries/${id}/days/${day3.id}/items`)
      .send({ kind: 'accommodation', targetId: stay.accommodation.id, reservationId: othersReservation.id })
      .expect(404);
    const mismatch = await tourist
      .patch(`${API}/itineraries/${id}/days/${day2.id}/items/${experienceItem.body.id}`)
      .send({ reservationId: myStayReservation.id })
      .expect(400);
    expect(mismatch.body.error.message).toBe('Esta reserva é de outro serviço.');
    const linked = await tourist
      .patch(`${API}/itineraries/${id}/days/${day1.id}/items/${stayItem.body.id}`)
      .send({ reservationId: myStayReservation.id, endTime: '18:00' })
      .expect(200);
    expect(linked.body.reservation).toMatchObject({ id: myStayReservation.id, status: 'confirmed', totalCents: 100000 });

    const summary = await tourist.get(`${API}/itineraries/${id}/summary`).expect(200);
    expect(summary.body).toMatchObject({
      dayCount: 3,
      counts: { items: 3, accommodations: 1, experiences: 1, notes: 1, linkedReservations: 1, unbookedServices: 1 },
      bookedTotalCents: 100000,
      estimatedUnbookedCents: 15000,
      estimatedTotalCents: 115000,
    });
    expect(summary.body.reservations[0]).toMatchObject({ code: myStayReservation.code, listingName: 'Chalé do Cânion' });

    const shifted = await tourist
      .patch(`${API}/itineraries/${id}`)
      .send({ startDate: isoDay(21), endDate: isoDay(24) })
      .expect(200);
    expect(shifted.body.days.map((day: { dayNumber: number; date: string }) => [day.dayNumber, day.date])).toEqual([
      [1, isoDay(21)],
      [2, isoDay(22)],
      [3, isoDay(23)],
      [4, isoDay(24)],
    ]);
    expect(shifted.body.days[0].id).toBe(day2.id);
    expect(shifted.body.days[0].items.map((item: { id: string }) => item.id)).toEqual([experienceItem.body.id, noteItem.body.id]);
    expect(shifted.body.days.flatMap((day: { items: { id: string }[] }) => day.items.map((item) => item.id))).not.toContain(
      stayItem.body.id,
    );

    const other = await ctx.login('rot-outra@viajar.test');
    await other.get(`${API}/itineraries/${id}`).expect(404);
    await other.patch(`${API}/itineraries/${id}`).send({ title: 'Invadido' }).expect(404);
    await other
      .post(`${API}/itineraries/${id}/days/${day2.id}/items`)
      .send({ kind: 'note', note: 'oi' })
      .expect(404);

    await request(ctx.app.getHttpServer()).get(`${API}/itineraries/public/${created.body.slug}`).expect(404);
    await tourist.patch(`${API}/itineraries/${id}`).send({ visibility: 'public' }).expect(200);
    const publicList = await request(ctx.app.getHttpServer()).get(`${API}/itineraries/public`).expect(200);
    expect(publicList.body.data).toEqual([
      expect.objectContaining({ id, authorFirstName: 'Pessoa', dayCount: 4, itemCount: 2 }),
    ]);
    const publicDetail = await request(ctx.app.getHttpServer()).get(`${API}/itineraries/public/${created.body.slug}`).expect(200);
    expect(publicDetail.body.days[0].items.every((item: { reservation: unknown }) => item.reservation === null)).toBe(true);

    const mine = await tourist.get(`${API}/itineraries`).expect(200);
    expect(mine.body.meta.total).toBe(1);

    await tourist.delete(`${API}/itineraries/${id}/days/${day2.id}/items/${noteItem.body.id}`).expect(204);
    await tourist.delete(`${API}/itineraries/${id}`).expect(204);
    await tourist.get(`${API}/itineraries/${id}`).expect(404);
  });
});
