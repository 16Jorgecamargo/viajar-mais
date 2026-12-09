import { randomUUID } from 'node:crypto';
import { DataSource, ObjectLiteral, EntityTarget } from 'typeorm';
import { Category } from '../src/modules/catalog/entities/category.entity';
import { ExperienceSession } from '../src/modules/experiences/entities/experience-session.entity';
import { Experience } from '../src/modules/experiences/entities/experience.entity';
import { ExperiencePhoto } from '../src/modules/experiences/entities/experience-photo.entity';
import { Destination } from '../src/modules/geo/entities/destination.entity';
import { Region } from '../src/modules/geo/entities/region.entity';
import { AccommodationPhoto } from '../src/modules/lodging/entities/accommodation-photo.entity';
import { AccommodationUnit } from '../src/modules/lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../src/modules/lodging/entities/accommodation.entity';
import { Availability } from '../src/modules/lodging/entities/availability.entity';
import { PartnerProfile } from '../src/modules/partners/entities/partner-profile.entity';
import { PaymentTransaction } from '../src/modules/payments/entities/payment-transaction.entity';
import { ReservationItem } from '../src/modules/reservations/entities/reservation-item.entity';
import { Reservation } from '../src/modules/reservations/entities/reservation.entity';
import { Review } from '../src/modules/reviews/entities/review.entity';

let sequence = 0;
function next(): number {
  sequence += 1;
  return sequence;
}

async function insert<T extends ObjectLiteral>(dataSource: DataSource, entity: EntityTarget<T>, values: Partial<T>): Promise<T> {
  const repository = dataSource.getRepository(entity);
  return repository.save(repository.create(values as T));
}

export function isoDay(offsetDays: number): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  return new Date(Date.parse(`${today}T00:00:00Z`) + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

export interface CatalogBase {
  region: Region;
  otherRegion: Region;
  destination: Destination;
  otherDestination: Destination;
  stayCategory: Category;
  trailCategory: Category;
  natureCategory: Category;
}

export async function seedCatalogBase(dataSource: DataSource): Promise<CatalogBase> {
  const region = await insert(dataSource, Region, {
    code: 'campos-gerais',
    name: 'Campos Gerais',
    description: 'Cânions e campos',
    outlinePath: 'M0 0',
    color: '#aa8844',
    sortOrder: 1,
  });
  const otherRegion = await insert(dataSource, Region, {
    code: 'litoral',
    name: 'Litoral',
    description: 'Mar e Mata Atlântica',
    outlinePath: 'M1 1',
    color: '#2277aa',
    sortOrder: 2,
  });
  const natureCategory = await insert(dataSource, Category, { scope: 'destination', slug: 'natureza', name: 'Natureza' });
  const trailCategory = await insert(dataSource, Category, { scope: 'experience', slug: 'trilhas', name: 'Trilhas' });
  const stayCategory = await insert(dataSource, Category, { scope: 'accommodation', slug: 'pousada', name: 'Pousada' });
  const destination = await insert(dataSource, Destination, {
    slug: 'tibagi',
    name: 'Tibagi',
    municipality: 'Tibagi',
    regionCode: region.code,
    categoryId: natureCategory.id,
    summary: 'Cânion do Guartelá',
    coverImage: '/assets/images/tibagi.webp',
    isFeatured: true,
    status: 'published',
  });
  const otherDestination = await insert(dataSource, Destination, {
    slug: 'morretes',
    name: 'Morretes',
    municipality: 'Morretes',
    regionCode: otherRegion.code,
    summary: 'Barreado e rio Nhundiaquara',
    isFeatured: false,
    status: 'published',
  });
  return { region, otherRegion, destination, otherDestination, stayCategory, trailCategory, natureCategory };
}

export async function createPartner(
  dataSource: DataSource,
  userId: string,
  kind: 'lodging' | 'experience',
  tradeName: string,
  status = 'approved',
): Promise<PartnerProfile> {
  return insert(dataSource, PartnerProfile, {
    userId,
    kind,
    tradeName,
    document: '11222333000181',
    phone: '(41) 99999-0000',
    description: 'Parceiro de teste com descrição longa o bastante.',
    status,
  });
}

export interface StayFixture {
  accommodation: Accommodation;
  unit: AccommodationUnit;
}

export async function createStay(
  dataSource: DataSource,
  input: {
    partnerId: string;
    destinationId: string;
    categoryId: string;
    name: string;
    status?: string;
    ratingAvg?: number;
    ratingCount?: number;
    bookingCount?: number;
    priceCents?: number;
    quantity?: number;
    availabilityDays?: { offset: number; reserved: number }[];
  },
): Promise<StayFixture> {
  const index = next();
  const accommodation = await insert(dataSource, Accommodation, {
    partnerId: input.partnerId,
    destinationId: input.destinationId,
    categoryId: input.categoryId,
    slug: `stay-${index}`,
    name: input.name,
    summary: `Resumo de ${input.name}`,
    description: 'Descrição completa da hospedagem.',
    address: 'Rua das Araucárias, 100',
    status: input.status ?? 'published',
    ratingAvg: input.ratingAvg ?? 0,
    ratingCount: input.ratingCount ?? 0,
    bookingCount: input.bookingCount ?? 0,
    minPriceCents: input.priceCents ?? 30000,
  });
  await insert(dataSource, AccommodationPhoto, {
    accommodationId: accommodation.id,
    url: `/uploads/stay-${index}.webp`,
    alt: `Foto de ${input.name}`,
    sortOrder: 0,
  });
  const quantity = input.quantity ?? 2;
  const unit = await insert(dataSource, AccommodationUnit, {
    accommodationId: accommodation.id,
    name: 'Duplo',
    capacity: 2,
    basePriceCents: input.priceCents ?? 30000,
    quantity,
  });
  for (const day of input.availabilityDays ?? []) {
    await insert(dataSource, Availability, {
      unitId: unit.id,
      date: isoDay(day.offset),
      totalUnits: quantity,
      reservedUnits: day.reserved,
    });
  }
  return { accommodation, unit };
}

export interface ExperienceFixture {
  experience: Experience;
  session: ExperienceSession;
}

export async function createExperience(
  dataSource: DataSource,
  input: {
    partnerId: string;
    destinationId: string;
    categoryId: string;
    name: string;
    status?: string;
    ratingAvg?: number;
    ratingCount?: number;
    bookingCount?: number;
    priceCents?: number;
    sessionOffsetDays?: number;
    capacity?: number;
    reservedSeats?: number;
  },
): Promise<ExperienceFixture> {
  const index = next();
  const experience = await insert(dataSource, Experience, {
    partnerId: input.partnerId,
    destinationId: input.destinationId,
    categoryId: input.categoryId,
    slug: `experience-${index}`,
    name: input.name,
    summary: `Resumo de ${input.name}`,
    description: 'Descrição completa da experiência.',
    meetingPoint: 'Portal do parque',
    durationMinutes: 180,
    pricePerPersonCents: input.priceCents ?? 12000,
    maxCapacity: 10,
    status: input.status ?? 'published',
    ratingAvg: input.ratingAvg ?? 0,
    ratingCount: input.ratingCount ?? 0,
    bookingCount: input.bookingCount ?? 0,
  });
  await insert(dataSource, ExperiencePhoto, {
    experienceId: experience.id,
    url: `/uploads/experience-${index}.webp`,
    alt: `Foto de ${input.name}`,
    sortOrder: 0,
  });
  const startsAt = new Date(Date.parse(`${isoDay(input.sessionOffsetDays ?? 3)}T12:00:00Z`));
  const session = await insert(dataSource, ExperienceSession, {
    experienceId: experience.id,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 3 * 3_600_000),
    capacity: input.capacity ?? 10,
    reservedSeats: input.reservedSeats ?? 0,
    status: 'open',
  });
  return { experience, session };
}

export async function createReservation(
  dataSource: DataSource,
  input: {
    userId: string;
    stay?: StayFixture;
    experience?: ExperienceFixture;
    status: string;
    totalCents: number;
    checkInOffset?: number;
    nights?: number;
    refundCents?: number;
    charge?: { status?: string; amountCents?: number };
    refund?: { amountCents: number };
  },
): Promise<Reservation> {
  const index = next();
  const isStay = Boolean(input.stay);
  const nights = input.nights ?? 2;
  const checkIn = isStay ? isoDay(input.checkInOffset ?? 2) : null;
  const reservation = await insert(dataSource, Reservation, {
    code: `VJ-T${String(index).padStart(5, '0')}`,
    userId: input.userId,
    kind: isStay ? 'lodging' : 'experience',
    accommodationId: input.stay?.accommodation.id ?? null,
    experienceId: input.experience?.experience.id ?? null,
    status: input.status,
    checkIn,
    checkOut: isStay ? isoDay((input.checkInOffset ?? 2) + nights) : null,
    nights: isStay ? nights : null,
    guests: 2,
    subtotalCents: input.totalCents,
    discountCents: 0,
    totalCents: input.totalCents,
    cancellationPolicy: 'moderate',
    refundCents: input.refundCents ?? 0,
    idempotencyKey: randomUUID(),
  });
  await insert(dataSource, ReservationItem, {
    reservationId: reservation.id,
    unitId: input.stay?.unit.id ?? null,
    sessionId: input.experience?.session.id ?? null,
    label: isStay ? `Duplo · ${nights} noites` : '2 pessoas',
    quantity: isStay ? 1 : 2,
    unitPriceCents: input.totalCents,
    nights: isStay ? nights : null,
    lineTotalCents: input.totalCents,
  });
  if (input.charge) {
    await insert(dataSource, PaymentTransaction, {
      reservationId: reservation.id,
      type: 'charge',
      method: 'demo_pix',
      status: input.charge.status ?? 'approved',
      amountCents: input.charge.amountCents ?? input.totalCents,
      reference: `PAY-T${index}`,
      processedAt: new Date(),
    });
  }
  if (input.refund) {
    await insert(dataSource, PaymentTransaction, {
      reservationId: reservation.id,
      type: 'refund',
      method: 'demo_pix',
      status: 'approved',
      amountCents: input.refund.amountCents,
      reference: `REF-T${index}`,
      processedAt: new Date(),
    });
  }
  return reservation;
}

export async function createReview(
  dataSource: DataSource,
  input: { reservation: Reservation; rating: number; comment: string; title?: string; status?: string },
): Promise<Review> {
  return insert(dataSource, Review, {
    reservationId: input.reservation.id,
    userId: input.reservation.userId,
    accommodationId: input.reservation.accommodationId,
    experienceId: input.reservation.experienceId,
    rating: input.rating,
    title: input.title ?? 'Viagem ótima',
    comment: input.comment,
    status: input.status ?? 'published',
  });
}
