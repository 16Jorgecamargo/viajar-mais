import { Injectable } from '@nestjs/common';
import { FavoriteTarget } from '@viajar/contracts';
import { DataSource, EntityManager, In } from 'typeorm';
import { Destination } from '../geo/entities/destination.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { ItineraryDay } from './entities/itinerary-day.entity';
import { ItineraryItem } from './entities/itinerary-item.entity';
import { TravelItinerary } from './entities/travel-itinerary.entity';

export interface ReservationLink {
  id: string;
  code: string;
  kind: string;
  status: string;
  totalCents: number;
  checkIn: string | null;
  checkOut: string | null;
  accommodationId: string | null;
  experienceId: string | null;
  listingName: string;
}

export interface ItineraryCounts {
  itineraryId: string;
  dayCount: number;
  itemCount: number;
}

@Injectable()
export class ItinerariesRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  manager(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  findOwned(userId: string, id: string, manager?: EntityManager): Promise<TravelItinerary | null> {
    return this.manager(manager)
      .getRepository(TravelItinerary)
      .findOne({ where: { id, userId }, relations: { destination: true } });
  }

  findPublicBySlug(slug: string): Promise<TravelItinerary | null> {
    return this.dataSource
      .getRepository(TravelItinerary)
      .findOne({ where: { slug, visibility: 'public' }, relations: { destination: true, user: true } });
  }

  async listOwned(userId: string, page: number, pageSize: number): Promise<[TravelItinerary[], number]> {
    return this.dataSource.getRepository(TravelItinerary).findAndCount({
      where: { userId },
      relations: { destination: true },
      order: { startDate: 'ASC', createdAt: 'DESC', id: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async listPublic(page: number, pageSize: number): Promise<[TravelItinerary[], number]> {
    return this.dataSource.getRepository(TravelItinerary).findAndCount({
      where: { visibility: 'public' },
      relations: { destination: true, user: true },
      order: { updatedAt: 'DESC', id: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async counts(itineraryIds: string[]): Promise<Map<string, ItineraryCounts>> {
    const result = new Map<string, ItineraryCounts>();
    if (itineraryIds.length === 0) return result;
    const rows: { itineraryId: string; dayCount: number; itemCount: number }[] = await this.dataSource.query(
      `SELECT d."itinerary_id" AS itineraryId, COUNT(DISTINCT d."id") AS dayCount, COUNT(i."id") AS itemCount
       FROM "itinerary_day" d
       LEFT JOIN "itinerary_item" i ON i."day_id" = d."id"
       WHERE d."itinerary_id" IN (${itineraryIds.map(() => '?').join(', ')})
       GROUP BY d."itinerary_id"`,
      itineraryIds,
    );
    for (const row of rows) {
      result.set(row.itineraryId, {
        itineraryId: row.itineraryId,
        dayCount: Number(row.dayCount),
        itemCount: Number(row.itemCount),
      });
    }
    return result;
  }

  build(values: Partial<TravelItinerary>, manager?: EntityManager): TravelItinerary {
    return this.manager(manager).getRepository(TravelItinerary).create(values);
  }

  saveItinerary(itinerary: TravelItinerary, manager?: EntityManager): Promise<TravelItinerary> {
    return this.manager(manager).getRepository(TravelItinerary).save(itinerary);
  }

  async updateItinerary(id: string, changes: Partial<TravelItinerary>, manager: EntityManager): Promise<void> {
    await manager.getRepository(TravelItinerary).update({ id }, { ...changes, updatedAt: new Date() });
  }

  async deleteItinerary(id: string): Promise<void> {
    await this.dataSource.getRepository(TravelItinerary).delete({ id });
  }

  slugExists(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.manager(manager).getRepository(TravelItinerary).exists({ where: { slug } });
  }

  destinationExists(id: string, manager?: EntityManager): Promise<boolean> {
    return this.manager(manager).getRepository(Destination).exists({ where: { id } });
  }

  findDays(itineraryId: string, manager?: EntityManager): Promise<ItineraryDay[]> {
    return this.manager(manager)
      .getRepository(ItineraryDay)
      .find({ where: { itineraryId }, order: { dayNumber: 'ASC' } });
  }

  findDay(itineraryId: string, dayId: string, manager?: EntityManager): Promise<ItineraryDay | null> {
    return this.manager(manager).getRepository(ItineraryDay).findOne({ where: { id: dayId, itineraryId } });
  }

  saveDay(day: ItineraryDay, manager?: EntityManager): Promise<ItineraryDay> {
    return this.manager(manager).getRepository(ItineraryDay).save(day);
  }

  async insertDays(itineraryId: string, days: { dayNumber: number; date: string }[], manager: EntityManager): Promise<void> {
    if (days.length === 0) return;
    const repository = manager.getRepository(ItineraryDay);
    await repository.save(days.map((day) => repository.create({ itineraryId, dayNumber: day.dayNumber, date: day.date, title: null })));
  }

  async deleteDays(ids: string[], manager: EntityManager): Promise<void> {
    if (ids.length === 0) return;
    await manager.getRepository(ItineraryDay).delete({ id: In(ids) });
  }

  async updateDayNumber(id: string, dayNumber: number, date: string, manager: EntityManager): Promise<void> {
    await manager.getRepository(ItineraryDay).update({ id }, { dayNumber, date });
  }

  findItems(dayIds: string[], manager?: EntityManager): Promise<ItineraryItem[]> {
    if (dayIds.length === 0) return Promise.resolve([]);
    return this.manager(manager)
      .getRepository(ItineraryItem)
      .find({ where: { dayId: In(dayIds) }, order: { position: 'ASC', createdAt: 'ASC' } });
  }

  findItem(dayId: string, itemId: string, manager?: EntityManager): Promise<ItineraryItem | null> {
    return this.manager(manager).getRepository(ItineraryItem).findOne({ where: { id: itemId, dayId } });
  }

  buildItem(values: Partial<ItineraryItem>, manager?: EntityManager): ItineraryItem {
    return this.manager(manager).getRepository(ItineraryItem).create(values);
  }

  saveItem(item: ItineraryItem, manager?: EntityManager): Promise<ItineraryItem> {
    return this.manager(manager).getRepository(ItineraryItem).save(item);
  }

  async deleteItem(id: string, manager?: EntityManager): Promise<void> {
    await this.manager(manager).getRepository(ItineraryItem).delete({ id });
  }

  async updateItemPlacement(id: string, dayId: string, position: number, manager: EntityManager): Promise<void> {
    await manager.getRepository(ItineraryItem).update({ id }, { dayId, position });
  }

  async nextPosition(dayId: string, manager?: EntityManager): Promise<number> {
    const row = await this.manager(manager)
      .getRepository(ItineraryItem)
      .createQueryBuilder('item')
      .select('MAX(item.position)', 'max')
      .where('item.dayId = :dayId', { dayId })
      .getRawOne<{ max: number | null }>();
    return row?.max === null || row?.max === undefined ? 0 : Number(row.max) + 1;
  }

  async listingIsBookable(target: FavoriteTarget, id: string, manager?: EntityManager): Promise<boolean> {
    const table = target === 'accommodation' ? 'accommodation' : 'experience';
    const rows: unknown[] = await this.manager(manager).query(
      `SELECT 1 FROM "${table}" WHERE "id" = ? AND "status" = 'published' AND "deleted_at" IS NULL LIMIT 1`,
      [id],
    );
    return rows.length > 0;
  }

  findUserReservation(userId: string, reservationId: string, manager?: EntityManager): Promise<Reservation | null> {
    return this.manager(manager).getRepository(Reservation).findOne({ where: { id: reservationId, userId } });
  }

  async reservationLinks(ids: string[], manager?: EntityManager): Promise<Map<string, ReservationLink>> {
    const result = new Map<string, ReservationLink>();
    const unique = [...new Set(ids)];
    if (unique.length === 0) return result;
    const rows: ReservationLink[] = await this.manager(manager).query(
      `SELECT r."id" AS id, r."code" AS code, r."kind" AS kind, r."status" AS status, r."total_cents" AS totalCents,
              r."check_in" AS checkIn, r."check_out" AS checkOut, r."accommodation_id" AS accommodationId,
              r."experience_id" AS experienceId, COALESCE(a."name", e."name", '') AS listingName
       FROM "reservation" r
       LEFT JOIN "accommodation" a ON a."id" = r."accommodation_id"
       LEFT JOIN "experience" e ON e."id" = r."experience_id"
       WHERE r."id" IN (${unique.map(() => '?').join(', ')})`,
      unique,
    );
    for (const row of rows) result.set(row.id, { ...row, totalCents: Number(row.totalCents) });
    return result;
  }
}
