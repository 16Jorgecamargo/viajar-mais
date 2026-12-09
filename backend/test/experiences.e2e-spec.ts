import request from 'supertest';
import { ExperienceSession } from '../src/modules/experiences/entities/experience-session.entity';
import { CatalogFixtures, createPartner, futureDate, insertReservation, seedCatalogFixtures, tinyPng } from './catalog.fixtures';
import { API, createTestApp, TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['login']>>;

describe('Experiences: partner management, sessions and public search (e2e)', () => {
  let ctx: TestApp;
  let fixtures: CatalogFixtures;
  let guide: Agent;
  let otherGuide: Agent;
  let admin: Agent;
  let touristId: string;
  let experienceId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    fixtures = await seedCatalogFixtures(ctx.dataSource);
    await ctx.createUser('admin@viajar.test', ['tourist', 'admin']);
    touristId = await ctx.createUser('turista@viajar.test', ['tourist']);
    await createPartner(ctx, 'guia@viajar.test', 'experience');
    await createPartner(ctx, 'outro-guia@viajar.test', 'experience');
    await createPartner(ctx, 'pousada@viajar.test', 'lodging');
    await createPartner(ctx, 'guia-pendente@viajar.test', 'experience', 'pending');
    admin = await ctx.login('admin@viajar.test');
    guide = await ctx.login('guia@viajar.test');
    otherGuide = await ctx.login('outro-guia@viajar.test');
  });

  afterAll(async () => {
    await ctx.close();
  });

  const experienceBody = () => ({
    destinationId: fixtures.destinations.ilhaDoMel.id,
    categoryId: fixtures.categories.passeios.id,
    name: 'Trilha do Farol das Conchas',
    summary: 'Caminhada leve até o farol com guia local.',
    description: 'Saída de Nova Brasília pela trilha costeira até o Farol das Conchas, com paradas para fotos e banho de mar.',
    meetingPoint: 'Trapiche de Nova Brasília',
    durationMinutes: 180,
    pricePerPersonCents: 9000,
    maxCapacity: 12,
    minAge: 8,
  });

  it('applies RN03 and the partner kind on experience routes', async () => {
    const pending = await ctx.login('guia-pendente@viajar.test');
    expect((await pending.get(`${API}/partner/experiences`).expect(403)).body.error.code).toBe('PARTNER_NOT_APPROVED');
    const lodging = await ctx.login('pousada@viajar.test');
    expect((await lodging.get(`${API}/partner/experiences`).expect(403)).body.error.code).toBe('FORBIDDEN');
    await request(ctx.app.getHttpServer()).get(`${API}/partner/experiences`).expect(401);
  });

  it('creates a draft experience with photos', async () => {
    const wrongCategory = await guide
      .post(`${API}/partner/experiences`)
      .send({ ...experienceBody(), categoryId: fixtures.categories.pousada.id })
      .expect(400);
    expect(wrongCategory.body.error.code).toBe('VALIDATION_FAILED');
    const created = await guide.post(`${API}/partner/experiences`).send(experienceBody()).expect(201);
    experienceId = created.body.id;
    expect(created.body).toMatchObject({
      slug: 'trilha-do-farol-das-conchas',
      status: 'draft',
      cancellationPolicy: 'flexible',
      destination: { slug: 'ilha-do-mel' },
      region: { code: 'litoral' },
    });
    await guide
      .post(`${API}/partner/experiences/${experienceId}/photos`)
      .attach('file', tinyPng, { filename: 'farol.png', contentType: 'image/png' })
      .expect(201);
    const again = await guide.post(`${API}/partner/experiences`).send(experienceBody()).expect(201);
    expect(again.body.slug).toBe('trilha-do-farol-das-conchas-2');
    await guide.delete(`${API}/partner/experiences/${again.body.id}`).expect(204);
  });

  it('creates sessions in bulk, skipping duplicates and validating capacity', async () => {
    const from = futureDate(1);
    const to = futureDate(14);
    const bulk = await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions/bulk`)
      .send({ from, to, weekdays: [0, 1, 2, 3, 4, 5, 6], times: ['09:00', '14:00'] })
      .expect(201);
    expect(bulk.body).toEqual({ created: 28, skipped: 0 });
    const repeat = await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions/bulk`)
      .send({ from, to, weekdays: [0, 1, 2, 3, 4, 5, 6], times: ['09:00'] })
      .expect(201);
    expect(repeat.body).toEqual({ created: 0, skipped: 14 });
    const tooBig = await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions/bulk`)
      .send({ from, to, weekdays: [1], times: ['18:00'], capacity: 40 })
      .expect(400);
    expect(tooBig.body.error.code).toBe('CAPACITY_EXCEEDED');
    await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions/bulk`)
      .send({ from, to, weekdays: [], times: ['18:00'] })
      .expect(400);
    await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions/bulk`)
      .send({ from, to: futureDate(400), weekdays: [1], times: ['18:00'] })
      .expect(400);

    const list = await guide.get(`${API}/partner/experiences/${experienceId}/sessions`).query({ from, to }).expect(200);
    expect(list.body.data).toHaveLength(28);
    expect(list.body.data[0]).toMatchObject({ capacity: 12, reservedSeats: 0, seatsLeft: 12, priceCents: null, effectivePriceCents: 9000, status: 'open' });
    expect(list.body.data[0].startsAt).toBe(new Date(`${from}T09:00:00-03:00`).toISOString());
    expect(list.body.data[0].endsAt).toBe(new Date(`${from}T12:00:00-03:00`).toISOString());
  });

  it('creates a single session with its own price and refuses duplicates and past instants', async () => {
    const startsAt = new Date(`${futureDate(20)}T16:30:00-03:00`).toISOString();
    const single = await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions`)
      .send({ startsAt, capacity: 6, priceCents: 12000 })
      .expect(201);
    expect(single.body).toMatchObject({ capacity: 6, priceCents: 12000, effectivePriceCents: 12000, seatsLeft: 6 });
    await guide.post(`${API}/partner/experiences/${experienceId}/sessions`).send({ startsAt }).expect(409);
    const past = await guide
      .post(`${API}/partner/experiences/${experienceId}/sessions`)
      .send({ startsAt: new Date(Date.now() - 3_600_000).toISOString() })
      .expect(400);
    expect(past.body.error.code).toBe('INVALID_DATE_RANGE');
  });

  it('protects reserved seats on capacity changes and cancellation and lists participants', async () => {
    const sessions = await guide.get(`${API}/partner/experiences/${experienceId}/sessions`).expect(200);
    const [busy, empty] = sessions.body.data as Array<{ id: string }>;
    await ctx.dataSource.getRepository(ExperienceSession).update({ id: busy.id }, { reservedSeats: 3 });
    await insertReservation(ctx, {
      userId: touristId,
      kind: 'experience',
      experienceId,
      sessionId: busy.id,
      status: 'confirmed',
      quantity: 3,
    });
    await insertReservation(ctx, {
      userId: touristId,
      kind: 'experience',
      experienceId,
      sessionId: busy.id,
      status: 'cancelled',
      quantity: 2,
    });

    const shrink = await guide.patch(`${API}/partner/experiences/${experienceId}/sessions/${busy.id}`).send({ capacity: 2 }).expect(409);
    expect(shrink.body.error.code).toBe('CONFLICT');
    const resized = await guide
      .patch(`${API}/partner/experiences/${experienceId}/sessions/${busy.id}`)
      .send({ capacity: 5, priceCents: 9900 })
      .expect(200);
    expect(resized.body).toMatchObject({ capacity: 5, reservedSeats: 3, seatsLeft: 2, priceCents: 9900 });

    const blocked = await guide.post(`${API}/partner/experiences/${experienceId}/sessions/${busy.id}/cancel`).expect(409);
    expect(blocked.body.error).toEqual({ code: 'CONFLICT', message: 'Sessão com participantes: cancele as reservas antes' });
    const cancelled = await guide.post(`${API}/partner/experiences/${experienceId}/sessions/${empty.id}/cancel`).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', seatsLeft: 0 });
    await guide.post(`${API}/partner/experiences/${experienceId}/sessions/${empty.id}/cancel`).expect(409);

    const participants = await guide
      .get(`${API}/partner/experiences/${experienceId}/sessions/${busy.id}/participants`)
      .expect(200);
    expect(participants.body.totalParticipants).toBe(3);
    expect(participants.body.data).toEqual([
      expect.objectContaining({ name: 'Pessoa de Teste', participants: 3, status: 'confirmed' }),
    ]);

    const deletion = await guide.delete(`${API}/partner/experiences/${experienceId}`).expect(409);
    expect(deletion.body.error.code).toBe('CONFLICT');
  });

  it('hides another provider resources with 404', async () => {
    const sessions = await guide.get(`${API}/partner/experiences/${experienceId}/sessions`).expect(200);
    const sessionId = sessions.body.data[0].id;
    await otherGuide.get(`${API}/partner/experiences/${experienceId}`).expect(404);
    await otherGuide.patch(`${API}/partner/experiences/${experienceId}`).send({ name: 'Outro nome' }).expect(404);
    await otherGuide.get(`${API}/partner/experiences/${experienceId}/sessions`).expect(404);
    await otherGuide
      .post(`${API}/partner/experiences/${experienceId}/sessions/bulk`)
      .send({ from: futureDate(1), to: futureDate(2), weekdays: [1], times: ['10:00'] })
      .expect(404);
    await otherGuide.post(`${API}/partner/experiences/${experienceId}/sessions/${sessionId}/cancel`).expect(404);
    await otherGuide.get(`${API}/partner/experiences/${experienceId}/sessions/${sessionId}/participants`).expect(404);
  });

  it('publishes after approval and serves list and detail with upcoming sessions', async () => {
    await request(ctx.app.getHttpServer()).get(`${API}/experiences/trilha-do-farol-das-conchas`).expect(404);
    await guide.post(`${API}/partner/experiences/${experienceId}/submit`).expect(200);
    const queue = await admin.get(`${API}/admin/listings`).query({ type: 'experience' }).expect(200);
    expect(queue.body.data[0]).toMatchObject({ id: experienceId, type: 'experience', status: 'pending_review' });
    await admin.post(`${API}/admin/experiences/${experienceId}/approve`).expect(200);

    const adminDetail = await admin.get(`${API}/admin/experiences/${experienceId}`).expect(200);
    const horizon = Date.now() + 60 * 86_400_000;
    expect(adminDetail.body.upcomingSessions.length).toBeGreaterThanOrEqual(28);
    for (const session of adminDetail.body.upcomingSessions as { startsAt: string }[]) {
      expect(Date.parse(session.startsAt)).toBeGreaterThan(Date.now());
      expect(Date.parse(session.startsAt)).toBeLessThan(horizon);
    }
    expect(adminDetail.body.upcomingSessions[0]).toEqual(
      expect.objectContaining({ capacity: expect.any(Number), reservedSeats: expect.any(Number), seatsLeft: expect.any(Number) }),
    );
    expect(adminDetail.body.upcomingSessions.some((session: { reservedSeats: number }) => session.reservedSeats > 0)).toBe(true);
    const guideAttempt = await guide.get(`${API}/admin/experiences/${experienceId}`).expect(403);
    expect(guideAttempt.body.error.code).toBe('FORBIDDEN');
    await admin.get(`${API}/admin/experiences/0b7d2c55-2b0b-4c1e-9d43-7d5bb2f0c111`).expect(404);

    const list = await request(ctx.app.getHttpServer()).get(`${API}/experiences`).expect(200);
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0]).toMatchObject({
      slug: 'trilha-do-farol-das-conchas',
      pricePerPersonCents: 9000,
      fromPriceCents: 9000,
      durationMinutes: 180,
      category: { slug: 'passeios' },
      destination: { slug: 'ilha-do-mel' },
    });
    expect(list.body.data[0].coverPhoto).not.toBeNull();

    const detail = await request(ctx.app.getHttpServer()).get(`${API}/experiences/trilha-do-farol-das-conchas`).expect(200);
    expect(detail.body).toMatchObject({ minAge: 8, partner: { tradeName: 'Parceiro guia' }, rating: { average: 0, count: 0 } });
    expect(detail.body.sessions).toHaveLength(28);
    expect(detail.body.sessions[0]).toMatchObject({ seatsLeft: 2, priceCents: 9900, capacity: 5 });
  });

  it('filters experiences by date, participants, price, category and region', async () => {
    const list = (query: Record<string, unknown>) =>
      request(ctx.app.getHttpServer()).get(`${API}/experiences`).query(query).expect(200);
    const firstDay = futureDate(1);
    expect((await list({ date: firstDay })).body.meta.total).toBe(1);
    expect((await list({ date: futureDate(30) })).body.meta.total).toBe(0);
    const priced = await list({ date: futureDate(20), participants: 6 });
    expect(priced.body.data[0].fromPriceCents).toBe(12000);
    expect((await list({ participants: 13 })).body.meta.total).toBe(0);
    expect((await list({ maxPrice: 5000 })).body.meta.total).toBe(0);
    expect((await list({ category: 'aventura' })).body.meta.total).toBe(0);
    expect((await list({ region: 'litoral', q: 'farol' })).body.meta.total).toBe(1);
    expect((await list({ region: 'campos-gerais' })).body.meta.total).toBe(0);
    await request(ctx.app.getHttpServer()).get(`${API}/experiences`).query({ date: '2027-02-30' }).expect(400);
  });

  it('rejects a second experience and suspends the published one', async () => {
    const second = await guide
      .post(`${API}/partner/experiences`)
      .send({ ...experienceBody(), name: 'Rapel no Buraco do Padre', destinationId: fixtures.destinations.pontaGrossa.id, categoryId: fixtures.categories.aventura.id })
      .expect(201);
    await guide.post(`${API}/partner/experiences/${second.body.id}/submit`).expect(200);
    const rejected = await admin
      .post(`${API}/admin/experiences/${second.body.id}/reject`)
      .send({ reason: 'Falta o seguro de aventura.' })
      .expect(200);
    expect(rejected.body.status).toBe('rejected');
    await admin.post(`${API}/admin/experiences/${second.body.id}/reject`).send({}).expect(400);
    await admin.post(`${API}/admin/experiences/${experienceId}/suspend`).send({ reason: 'x' }).expect(400);
    const suspended = await admin.post(`${API}/admin/experiences/${experienceId}/suspend`).expect(200);
    expect(suspended.body).toMatchObject({ status: 'suspended', rejectionReason: null });
    expect((await request(ctx.app.getHttpServer()).get(`${API}/experiences`).expect(200)).body.meta.total).toBe(0);
    const alerts = await guide.get(`${API}/notifications`).expect(200);
    expect(alerts.body.data[0]).toMatchObject({ title: 'Experiência suspensa' });
    expect(alerts.body.data[0].body).not.toContain('Motivo');
    await admin.post(`${API}/admin/experiences/${experienceId}/reinstate`).expect(200);
    const withReason = await admin.post(`${API}/admin/experiences/${experienceId}/suspend`).send({ reason: 'Trilha interditada.' }).expect(200);
    expect(withReason.body.rejectionReason).toBe('Trilha interditada.');
    await admin.post(`${API}/admin/experiences/${experienceId}/reinstate`).expect(200);
    const mine = await guide.get(`${API}/partner/experiences`).expect(200);
    expect(mine.body.data.map((item: { status: string }) => item.status).sort()).toEqual(['published', 'rejected']);
    expect(mine.body.data.find((item: { id: string }) => item.id === experienceId).upcomingSessions).toBe(28);
  });
});
