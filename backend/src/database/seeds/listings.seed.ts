import { CancellationPolicy } from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { ExperiencePhoto } from '../../modules/experiences/entities/experience-photo.entity';
import { ExperienceSession } from '../../modules/experiences/entities/experience-session.entity';
import { Experience } from '../../modules/experiences/entities/experience.entity';
import { AccommodationPhoto } from '../../modules/lodging/entities/accommodation-photo.entity';
import { AccommodationUnit } from '../../modules/lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../../modules/lodging/entities/accommodation.entity';
import { Availability } from '../../modules/lodging/entities/availability.entity';
import { GeoSeedResult } from './geo.seed';
import { accommodationCategorySlugs, categoriesData, destinationCategorySlugs, experiencesData, staysData } from './seed-data';
import { addDays, insertIgnoringConflicts, reais, saoPauloDate, saoPauloInstant, slugify, upsertBy } from './seed-helpers';
import { DemoUsers } from './users.seed';

const AVAILABILITY_DAYS = 365;
const SESSION_DAYS = 90;

const bedSetups: Record<number, string> = {
  1: '1 cama de solteiro',
  2: '1 cama de casal',
  4: '1 cama de casal e 2 camas de solteiro',
  5: '1 cama de casal e 3 camas de solteiro',
  6: '2 camas de casal e 2 camas de solteiro',
  8: '3 camas de casal e 2 camas de solteiro',
};

const includedByCategory: Record<string, string> = {
  tours: 'Guia local credenciado e seguro do passeio.',
  food: 'Degustação completa, bebidas sem álcool e acompanhamento de cozinheiro local.',
  adventure: 'Instrutor, equipamentos de segurança, capacete e seguro de aventura.',
  nature: 'Guia local, água e lanche leve na trilha.',
};

function cancellationPolicyFor(refundDays: number): CancellationPolicy {
  if (refundDays <= 2) return 'flexible';
  if (refundDays <= 5) return 'moderate';
  return 'strict';
}

function unitQuantity(stayIndex: number, roomIndex: number): number {
  return 3 + ((stayIndex * 3 + roomIndex * 2) % 4);
}

function sentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

export interface ListingsSeedResult {
  accommodationsBySlug: Map<string, Accommodation>;
  unitsByKey: Map<string, AccommodationUnit>;
  experiencesBySlug: Map<string, Experience>;
}

export async function seedListings(
  manager: EntityManager,
  geo: GeoSeedResult,
  users: DemoUsers,
): Promise<ListingsSeedResult> {
  const today = saoPauloDate();
  const accommodationsBySlug = new Map<string, Accommodation>();
  const unitsByKey = new Map<string, AccommodationUnit>();
  const experiencesBySlug = new Map<string, Experience>();
  const stayLabels = new Map(categoriesData.accommodation.map((item) => [item.id, item.label]));

  for (const [stayIndex, stay] of staysData.entries()) {
    const destination = geo.destinationsBySlug.get(stay.destination);
    if (!destination) throw new Error(`Unknown destination ${stay.destination}`);
    const category = geo.categoriesByKey.get(`accommodation:${accommodationCategorySlugs[stay.type]}`);
    if (!category) throw new Error(`Unknown stay type ${stay.type}`);
    const acceptsPets = stay.amenities.includes('Aceita pets');
    const accommodation = await upsertBy(
      manager,
      Accommodation,
      { slug: stay.id },
      {
        partnerId: users.partners.lodging.id,
        destinationId: destination.id,
        categoryId: category.id,
        name: stay.name,
        summary: sentence(stay.alt),
        description: `${stayLabels.get(stay.type)} em ${destination.name}. ${sentence(stay.alt)} Comodidades: ${stay.amenities.join(', ').toLowerCase()}.`,
        address: `${destination.municipality}, Paraná`,
        houseRules: `Silêncio entre 22h e 7h. ${acceptsPets ? 'Animais de estimação são bem-vindos.' : 'Não aceitamos animais de estimação.'} Proibido fumar nos ambientes fechados.`,
        checkInTime: '14:00',
        checkOutTime: '11:00',
        cancellationPolicy: cancellationPolicyFor(stay.refundDays),
        status: 'published',
        rejectionReason: null,
        deletedAt: null,
      },
    );
    accommodation.amenities = stay.amenities.map((name) => {
      const amenity = geo.amenitiesBySlug.get(slugify(name));
      if (!amenity) throw new Error(`Unknown amenity ${name}`);
      return amenity;
    });
    await manager.getRepository(Accommodation).save(accommodation);
    await upsertBy(
      manager,
      AccommodationPhoto,
      { accommodationId: accommodation.id, url: stay.image },
      { alt: stay.alt, sortOrder: 0 },
    );
    for (const [roomIndex, room] of stay.rooms.entries()) {
      const quantity = unitQuantity(stayIndex, roomIndex);
      const unit = await upsertBy(
        manager,
        AccommodationUnit,
        { accommodationId: accommodation.id, name: room.name },
        {
          description: `${room.name} para até ${room.capacity} ${room.capacity === 1 ? 'pessoa' : 'pessoas'}.`,
          capacity: room.capacity,
          bedSetup: bedSetups[room.capacity] ?? null,
          basePriceCents: reais(room.price),
          quantity,
          active: true,
        },
      );
      unitsByKey.set(`${stay.id}:${room.name}`, unit);
      const rows = Array.from({ length: AVAILABILITY_DAYS }, (_, offset) => ({
        unitId: unit.id,
        date: addDays(today, offset),
        totalUnits: quantity,
        reservedUnits: 0,
        priceCents: null,
        closed: false,
      }));
      await insertIgnoringConflicts(manager, Availability, rows);
      await manager
        .createQueryBuilder()
        .update(Availability)
        .set({ totalUnits: quantity })
        .where('unit_id = :unitId AND reserved_units <= :quantity AND total_units <> :quantity', {
          unitId: unit.id,
          quantity,
        })
        .execute();
    }
    accommodationsBySlug.set(stay.id, accommodation);
  }

  for (const item of experiencesData) {
    const destination = geo.destinationsBySlug.get(item.destinations[0]);
    if (!destination) throw new Error(`Unknown destination ${item.destinations[0]}`);
    const category = geo.categoriesByKey.get(`experience:${destinationCategorySlugs[item.category]}`);
    if (!category) throw new Error(`Unknown experience category ${item.category}`);
    const slug = slugify(item.name);
    const route = item.destinations
      .map((key) => geo.destinationsBySlug.get(key)?.name)
      .filter((name): name is string => Boolean(name));
    const experience = await upsertBy(
      manager,
      Experience,
      { slug },
      {
        partnerId: users.partners.experiences.id,
        destinationId: destination.id,
        categoryId: category.id,
        name: item.name,
        summary: item.text,
        description: `${item.text} ${sentence(item.alt)} Duração aproximada de ${item.hours} horas${route.length > 1 ? `, com roteiro por ${route.join(' e ')}` : ''}.`,
        meetingPoint: `Centro de ${destination.name}. O ponto exato chega junto com a confirmação da reserva.`,
        durationMinutes: item.hours * 60,
        pricePerPersonCents: reais(item.price),
        maxCapacity: item.capacity,
        minAge: item.category === 'adventure' ? 12 : 0,
        included: includedByCategory[item.category] ?? null,
        cancellationPolicy: item.category === 'adventure' ? 'moderate' : 'flexible',
        status: 'published',
        rejectionReason: null,
        deletedAt: null,
      },
    );
    await upsertBy(
      manager,
      ExperiencePhoto,
      { experienceId: experience.id, url: item.image },
      { alt: item.alt, sortOrder: 0 },
    );
    const sessions = [];
    for (let offset = 0; offset < SESSION_DAYS; offset += 1) {
      const date = addDays(today, offset);
      for (const time of item.sessions) {
        const startsAt = saoPauloInstant(date, time);
        sessions.push({
          experienceId: experience.id,
          startsAt,
          endsAt: new Date(startsAt.getTime() + item.hours * 60 * 60 * 1000),
          capacity: item.capacity,
          reservedSeats: 0,
          priceCents: null,
          status: 'open',
        });
      }
    }
    await insertIgnoringConflicts(manager, ExperienceSession, sessions);
    experiencesBySlug.set(slug, experience);
  }
  return { accommodationsBySlug, unitsByKey, experiencesBySlug };
}
