import { CancellationPolicy, PartnerKind } from '@viajar/contracts';
import { randomUUID } from 'node:crypto';
import { Category } from '../src/modules/catalog/entities/category.entity';
import { ExperienceSession } from '../src/modules/experiences/entities/experience-session.entity';
import { Experience } from '../src/modules/experiences/entities/experience.entity';
import { Destination } from '../src/modules/geo/entities/destination.entity';
import { Region } from '../src/modules/geo/entities/region.entity';
import { AccommodationUnit } from '../src/modules/lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../src/modules/lodging/entities/accommodation.entity';
import { Availability } from '../src/modules/lodging/entities/availability.entity';
import { PartnerProfile } from '../src/modules/partners/entities/partner-profile.entity';
import { addDays, localDate } from '../src/modules/reservations/reservation-rules';
import { TestApp } from './test-app';

export interface GeoFixture {
  destinationId: string;
  accommodationCategoryId: string;
  experienceCategoryId: string;
}

export interface PartnerFixture {
  userId: string;
  partnerId: string;
  email: string;
}

export interface StayOptions {
  policy?: CancellationPolicy;
  basePriceCents?: number;
  quantity?: number;
  capacity?: number;
  days?: number;
}

export interface StayFixture {
  accommodationId: string;
  unitId: string;
  slug: string;
}

export interface ExperienceOptions {
  policy?: CancellationPolicy;
  priceCents?: number;
  capacity?: number;
  startsAt?: Date;
  durationMinutes?: number;
}

export interface ExperienceFixture {
  experienceId: string;
  sessionId: string;
}

export const today = () => localDate();
export const dayFromToday = (days: number) => addDays(localDate(), days);

export async function ensureGeo(ctx: TestApp): Promise<GeoFixture> {
  const manager = ctx.dataSource.manager;
  const existing = await manager.getRepository(Destination).findOne({ where: { slug: 'morretes-teste' } });
  if (existing) {
    const categories = await manager.getRepository(Category).find();
    return {
      destinationId: existing.id,
      accommodationCategoryId: categories.find((category) => category.scope === 'accommodation')!.id,
      experienceCategoryId: categories.find((category) => category.scope === 'experience')!.id,
    };
  }
  await manager.getRepository(Region).save({
    code: 'litoral-teste',
    name: 'Litoral',
    description: 'Região de teste',
    outlinePath: 'M0 0',
    color: '#2f6f4e',
    sortOrder: 1,
  });
  const destination = await manager.getRepository(Destination).save({
    slug: 'morretes-teste',
    name: 'Morretes',
    municipality: 'Morretes',
    regionCode: 'litoral-teste',
    status: 'published',
  });
  const accommodationCategory = await manager
    .getRepository(Category)
    .save({ scope: 'accommodation', slug: 'pousada-teste', name: 'Pousada' });
  const experienceCategory = await manager
    .getRepository(Category)
    .save({ scope: 'experience', slug: 'trilha-teste', name: 'Trilha' });
  return {
    destinationId: destination.id,
    accommodationCategoryId: accommodationCategory.id,
    experienceCategoryId: experienceCategory.id,
  };
}

export async function createPartner(ctx: TestApp, email: string, kind: PartnerKind): Promise<PartnerFixture> {
  const userId = await ctx.createUser(email, ['tourist', kind === 'lodging' ? 'lodging_owner' : 'experience_provider']);
  const partner = await ctx.dataSource.manager.getRepository(PartnerProfile).save({
    userId,
    kind,
    tradeName: `Parceiro ${email.split('@')[0]}`,
    document: String(Math.floor(Math.random() * 1e11)).padStart(11, '0'),
    phone: '(41) 98888-0000',
    description: 'Parceiro criado pelo teste.',
    status: 'approved',
    reviewedAt: new Date(),
  });
  return { userId, partnerId: partner.id, email };
}

export async function createStay(
  ctx: TestApp,
  geo: GeoFixture,
  partner: PartnerFixture,
  options: StayOptions = {},
): Promise<StayFixture> {
  const manager = ctx.dataSource.manager;
  const slug = `pousada-${randomUUID().slice(0, 8)}`;
  const accommodation = await manager.getRepository(Accommodation).save({
    partnerId: partner.partnerId,
    destinationId: geo.destinationId,
    categoryId: geo.accommodationCategoryId,
    slug,
    name: `Pousada ${slug.slice(-4)}`,
    summary: 'Pousada de teste perto da serra.',
    description: 'Descrição de teste.',
    address: 'Rua das Flores, 100',
    checkInTime: '14:00',
    checkOutTime: '11:00',
    cancellationPolicy: options.policy ?? 'moderate',
    status: 'published',
  });
  const quantity = options.quantity ?? 3;
  const unit = await manager.getRepository(AccommodationUnit).save({
    accommodationId: accommodation.id,
    name: 'Duplo',
    capacity: options.capacity ?? 2,
    basePriceCents: options.basePriceCents ?? 20000,
    quantity,
    active: true,
  });
  const days = options.days ?? 40;
  await manager.getRepository(Availability).insert(
    Array.from({ length: days }, (_value, index) => ({
      unitId: unit.id,
      date: dayFromToday(index),
      totalUnits: quantity,
      reservedUnits: 0,
      priceCents: null,
      closed: false,
    })),
  );
  return { accommodationId: accommodation.id, unitId: unit.id, slug };
}

export async function createExperience(
  ctx: TestApp,
  geo: GeoFixture,
  partner: PartnerFixture,
  options: ExperienceOptions = {},
): Promise<ExperienceFixture> {
  const manager = ctx.dataSource.manager;
  const slug = `trilha-${randomUUID().slice(0, 8)}`;
  const duration = options.durationMinutes ?? 180;
  const experience = await manager.getRepository(Experience).save({
    partnerId: partner.partnerId,
    destinationId: geo.destinationId,
    categoryId: geo.experienceCategoryId,
    slug,
    name: `Trilha ${slug.slice(-4)}`,
    summary: 'Trilha guiada de teste.',
    description: 'Descrição de teste.',
    meetingPoint: 'Estação ferroviária',
    durationMinutes: duration,
    pricePerPersonCents: options.priceCents ?? 8900,
    maxCapacity: options.capacity ?? 10,
    minAge: 0,
    cancellationPolicy: options.policy ?? 'flexible',
    status: 'published',
  });
  const startsAt = options.startsAt ?? new Date(Date.now() + 10 * 86_400_000);
  const session = await manager.getRepository(ExperienceSession).save({
    experienceId: experience.id,
    startsAt,
    endsAt: new Date(startsAt.getTime() + duration * 60_000),
    capacity: options.capacity ?? 10,
    reservedSeats: 0,
    priceCents: null,
    status: 'open',
  });
  return { experienceId: experience.id, sessionId: session.id };
}

export async function reservedUnits(ctx: TestApp, unitId: string, date: string): Promise<number> {
  const row = await ctx.dataSource.manager.getRepository(Availability).findOneByOrFail({ unitId, date });
  return row.reservedUnits;
}

export function lodgingSelection(unitId: string, checkInOffset: number, nights: number, guests = 2, quantity = 1) {
  return {
    kind: 'lodging' as const,
    unitId,
    checkIn: dayFromToday(checkInOffset),
    checkOut: dayFromToday(checkInOffset + nights),
    guests,
    quantity,
  };
}

export const cardExpiry = { expMonth: 12, expYear: new Date().getUTCFullYear() + 3 };
export const approvedCard = { method: 'demo_card', card: { holder: 'Ana Souza', number: '4242 4242 4242 4242', ...cardExpiry } };
export const declinedCard = { method: 'demo_card', card: { holder: 'Ana Souza', number: '4242424242420000', ...cardExpiry } };
