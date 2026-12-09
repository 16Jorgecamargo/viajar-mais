import { PartnerKind, PartnerStatus, RoleCode } from '@viajar/contracts';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { Amenity } from '../src/modules/catalog/entities/amenity.entity';
import { Category } from '../src/modules/catalog/entities/category.entity';
import { addDays, todayInSaoPaulo } from '../src/modules/catalog/calendar';
import { Destination } from '../src/modules/geo/entities/destination.entity';
import { PointOfInterest } from '../src/modules/geo/entities/point-of-interest.entity';
import { Region } from '../src/modules/geo/entities/region.entity';
import { PartnerProfile } from '../src/modules/partners/entities/partner-profile.entity';
import { Reservation } from '../src/modules/reservations/entities/reservation.entity';
import { ReservationItem } from '../src/modules/reservations/entities/reservation-item.entity';
import { TestApp } from './test-app';

export interface CatalogFixtures {
  regions: { litoral: Region; camposGerais: Region };
  destinations: { morretes: Destination; ilhaDoMel: Destination; pontaGrossa: Destination; draft: Destination };
  categories: {
    pousada: Category;
    hotel: Category;
    passeios: Category;
    aventura: Category;
    natureza: Category;
    cultura: Category;
  };
  amenities: { wifi: Amenity; piscina: Amenity; cafe: Amenity };
}

export const tinyPng = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('0000000d49484452000000010000000108060000001f15c489', 'hex'),
]);

export async function seedCatalogFixtures(dataSource: DataSource): Promise<CatalogFixtures> {
  const regionRepository = dataSource.getRepository(Region);
  const litoral = await regionRepository.save(
    regionRepository.create({
      code: 'litoral',
      name: 'Litoral',
      description: 'Praias, ilhas e a Serra do Mar.',
      outlinePath: 'M0 0 L10 0 L10 10 Z',
      color: '#2F6B4F',
      sortOrder: 1,
    }),
  );
  const camposGerais = await regionRepository.save(
    regionRepository.create({
      code: 'campos-gerais',
      name: 'Campos Gerais',
      description: 'Cânions, arenitos e fazendas históricas.',
      outlinePath: 'M10 10 L20 10 L20 20 Z',
      color: '#A0522D',
      sortOrder: 2,
    }),
  );
  const categoryRepository = dataSource.getRepository(Category);
  const category = (scope: string, slug: string, name: string) =>
    categoryRepository.save(categoryRepository.create({ scope, slug, name, icon: null }));
  const categories = {
    pousada: await category('accommodation', 'pousada', 'Pousada'),
    hotel: await category('accommodation', 'hotel', 'Hotel'),
    passeios: await category('experience', 'passeios', 'Passeios'),
    aventura: await category('experience', 'aventura', 'Aventura'),
    natureza: await category('destination', 'natureza', 'Natureza'),
    cultura: await category('destination', 'cultura', 'Cultura'),
  };
  const amenityRepository = dataSource.getRepository(Amenity);
  const amenity = (slug: string, name: string) => amenityRepository.save(amenityRepository.create({ slug, name, icon: null }));
  const amenities = {
    wifi: await amenity('wi-fi', 'Wi-Fi'),
    piscina: await amenity('piscina', 'Piscina'),
    cafe: await amenity('cafe-da-manha', 'Café da manhã'),
  };
  const destinationRepository = dataSource.getRepository(Destination);
  const destination = (values: Partial<Destination>) =>
    destinationRepository.save(destinationRepository.create({ state: 'PR', status: 'published', isFeatured: false, ...values }));
  const destinations = {
    morretes: await destination({
      slug: 'morretes',
      name: 'Morretes',
      municipality: 'Morretes',
      regionCode: 'litoral',
      categoryId: categories.cultura.id,
      summary: 'Barreado, casario colonial e o trem da Serra do Mar.',
      isFeatured: true,
    }),
    ilhaDoMel: await destination({
      slug: 'ilha-do-mel',
      name: 'Ilha do Mel',
      municipality: 'Paranaguá',
      regionCode: 'litoral',
      categoryId: categories.natureza.id,
      summary: 'Praias sem carros e o Farol das Conchas.',
    }),
    pontaGrossa: await destination({
      slug: 'ponta-grossa',
      name: 'Ponta Grossa',
      municipality: 'Ponta Grossa',
      regionCode: 'campos-gerais',
      categoryId: categories.natureza.id,
      summary: 'Vila Velha e o Buraco do Padre.',
    }),
    draft: await destination({
      slug: 'antonina',
      name: 'Antonina',
      municipality: 'Antonina',
      regionCode: 'litoral',
      status: 'draft',
    }),
  };
  const pointRepository = dataSource.getRepository(PointOfInterest);
  await pointRepository.save(
    pointRepository.create({ destinationId: destinations.morretes.id, name: 'Rio Nhundiaquara', kind: 'natureza', description: null }),
  );
  return { regions: { litoral, camposGerais }, destinations, categories, amenities };
}

const partnerRoles: Record<PartnerKind, RoleCode> = { lodging: 'lodging_owner', experience: 'experience_provider' };

export async function createPartner(
  ctx: TestApp,
  email: string,
  kind: PartnerKind,
  status: PartnerStatus = 'approved',
): Promise<{ userId: string; partnerId: string }> {
  const roles: RoleCode[] = status === 'approved' ? ['tourist', partnerRoles[kind]] : ['tourist'];
  const userId = await ctx.createUser(email, roles);
  const repository = ctx.dataSource.getRepository(PartnerProfile);
  const profile = await repository.save(
    repository.create({
      userId,
      kind,
      tradeName: `Parceiro ${email.split('@')[0]}`,
      document: '11222333000181',
      phone: '(41) 99999-0000',
      description: 'Parceiro de teste com descrição suficiente para o cadastro.',
      status,
    }),
  );
  return { userId, partnerId: profile.id };
}

export function futureDate(offset: number): string {
  return addDays(todayInSaoPaulo(), offset);
}

export async function insertReservation(
  ctx: TestApp,
  values: {
    userId: string;
    kind: 'lodging' | 'experience';
    accommodationId?: string;
    experienceId?: string;
    unitId?: string;
    sessionId?: string;
    status: string;
    checkIn?: string;
    checkOut?: string;
    quantity: number;
  },
): Promise<Reservation> {
  const reservationRepository = ctx.dataSource.getRepository(Reservation);
  const reservation = await reservationRepository.save(
    reservationRepository.create({
      code: `VJ-${randomUUID().slice(0, 6).toUpperCase()}`,
      userId: values.userId,
      kind: values.kind,
      accommodationId: values.accommodationId ?? null,
      experienceId: values.experienceId ?? null,
      status: values.status,
      checkIn: values.checkIn ?? null,
      checkOut: values.checkOut ?? null,
      nights: null,
      guests: values.quantity,
      subtotalCents: 10000,
      discountCents: 0,
      totalCents: 10000,
      cancellationPolicy: 'flexible',
      idempotencyKey: randomUUID(),
    }),
  );
  const itemRepository = ctx.dataSource.getRepository(ReservationItem);
  await itemRepository.save(
    itemRepository.create({
      reservationId: reservation.id,
      unitId: values.unitId ?? null,
      sessionId: values.sessionId ?? null,
      label: 'Item de teste',
      quantity: values.quantity,
      unitPriceCents: 10000,
      nights: null,
      lineTotalCents: 10000,
    }),
  );
  return reservation;
}
