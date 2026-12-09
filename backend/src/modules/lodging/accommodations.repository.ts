import { Injectable } from '@nestjs/common';
import { ListingStatus, Paginated } from '@viajar/contracts';
import { Between, DataSource, EntityManager, In, MoreThan, MoreThanOrEqual } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { Amenity } from '../catalog/entities/amenity.entity';
import { Destination } from '../geo/entities/destination.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { ReservationItem } from '../reservations/entities/reservation-item.entity';
import { AccommodationPhoto } from './entities/accommodation-photo.entity';
import { AccommodationUnit } from './entities/accommodation-unit.entity';
import { Accommodation } from './entities/accommodation.entity';
import { Availability } from './entities/availability.entity';
import { AvailabilitySeedRow } from './stay-pricing';

const ACTIVE_RESERVATION_STATUSES = ['pending_payment', 'confirmed'];

@Injectable()
export class AccommodationsRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  private manager(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  findPublishedBySlug(slug: string): Promise<Accommodation | null> {
    return this.dataSource
      .getRepository(Accommodation)
      .createQueryBuilder('accommodation')
      .innerJoinAndSelect('accommodation.partner', 'partner')
      .innerJoinAndSelect('accommodation.destination', 'destination')
      .innerJoinAndSelect('destination.region', 'region')
      .innerJoinAndSelect('accommodation.category', 'category')
      .leftJoinAndSelect('accommodation.photos', 'photo')
      .leftJoinAndSelect('accommodation.amenities', 'amenity')
      .leftJoinAndSelect('accommodation.units', 'unit', 'unit.active = 1')
      .where('accommodation.slug = :slug', { slug })
      .andWhere("accommodation.status = 'published'")
      .andWhere("partner.status = 'approved'")
      .getOne();
  }

  findPublishedIdBySlug(slug: string): Promise<Accommodation | null> {
    return this.dataSource
      .getRepository(Accommodation)
      .createQueryBuilder('accommodation')
      .innerJoin('accommodation.partner', 'partner')
      .where('accommodation.slug = :slug', { slug })
      .andWhere("accommodation.status = 'published'")
      .andWhere("partner.status = 'approved'")
      .getOne();
  }

  findDetailed(id: string, partnerId?: string, manager?: EntityManager): Promise<Accommodation | null> {
    const query = this.manager(manager)
      .getRepository(Accommodation)
      .createQueryBuilder('accommodation')
      .innerJoinAndSelect('accommodation.partner', 'partner')
      .innerJoinAndSelect('accommodation.destination', 'destination')
      .innerJoinAndSelect('destination.region', 'region')
      .innerJoinAndSelect('accommodation.category', 'category')
      .leftJoinAndSelect('accommodation.photos', 'photo')
      .leftJoinAndSelect('accommodation.amenities', 'amenity')
      .leftJoinAndSelect('accommodation.units', 'unit')
      .where('accommodation.id = :id', { id });
    if (partnerId) query.andWhere('accommodation.partnerId = :partnerId', { partnerId });
    return query.getOne();
  }

  findOwned(id: string, partnerId: string, manager?: EntityManager): Promise<Accommodation | null> {
    return this.manager(manager).getRepository(Accommodation).findOne({ where: { id, partnerId } });
  }

  findWithPartner(id: string, manager?: EntityManager): Promise<Accommodation | null> {
    return this.manager(manager)
      .getRepository(Accommodation)
      .findOne({ where: { id }, relations: { partner: true } });
  }

  listByPartner(
    partnerId: string,
    status: ListingStatus | undefined,
    page: number,
    pageSize: number,
  ): Promise<Paginated<Accommodation>> {
    const query = this.dataSource
      .getRepository(Accommodation)
      .createQueryBuilder('accommodation')
      .innerJoinAndSelect('accommodation.destination', 'destination')
      .innerJoinAndSelect('accommodation.category', 'category')
      .loadRelationCountAndMap('accommodation.unitCount', 'accommodation.units', 'unit', (units) =>
        units.where('unit.active = 1'),
      )
      .where('accommodation.partnerId = :partnerId', { partnerId })
      .orderBy('accommodation.updatedAt', 'DESC')
      .addOrderBy('accommodation.id', 'ASC');
    if (status) query.andWhere('accommodation.status = :status', { status });
    return paginate(query, page, pageSize);
  }

  findPhotosFor(accommodationIds: string[]): Promise<AccommodationPhoto[]> {
    if (accommodationIds.length === 0) return Promise.resolve([]);
    return this.dataSource.getRepository(AccommodationPhoto).find({
      where: { accommodationId: In(accommodationIds) },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  slugTaken(slug: string): Promise<boolean> {
    return this.dataSource.getRepository(Accommodation).exists({ where: { slug }, withDeleted: true });
  }

  findDestination(id: string): Promise<Destination | null> {
    return this.dataSource.getRepository(Destination).findOne({ where: { id } });
  }

  save(accommodation: Accommodation, manager?: EntityManager): Promise<Accommodation> {
    return this.manager(manager).getRepository(Accommodation).save(accommodation);
  }

  build(values: Partial<Accommodation>): Accommodation {
    return this.dataSource.getRepository(Accommodation).create(values);
  }

  async replaceAmenities(accommodation: Accommodation, amenities: Amenity[], manager?: EntityManager): Promise<void> {
    const repository = this.manager(manager).getRepository(Accommodation);
    const current = await repository.findOne({ where: { id: accommodation.id }, relations: { amenities: true } });
    if (!current) return;
    current.amenities = amenities;
    await repository.save(current);
  }

  async softDelete(id: string): Promise<void> {
    await this.dataSource.getRepository(Accommodation).softDelete({ id });
  }

  hasFutureActiveReservations(accommodationId: string, today: string): Promise<boolean> {
    return this.dataSource.getRepository(Reservation).exists({
      where: { accommodationId, status: In(ACTIVE_RESERVATION_STATUSES), checkOut: MoreThan(today) },
    });
  }

  countPhotos(accommodationId: string): Promise<number> {
    return this.dataSource.getRepository(AccommodationPhoto).count({ where: { accommodationId } });
  }

  listPhotos(accommodationId: string): Promise<AccommodationPhoto[]> {
    return this.dataSource
      .getRepository(AccommodationPhoto)
      .find({ where: { accommodationId }, order: { sortOrder: 'ASC', id: 'ASC' } });
  }

  addPhoto(values: Partial<AccommodationPhoto>): Promise<AccommodationPhoto> {
    const repository = this.dataSource.getRepository(AccommodationPhoto);
    return repository.save(repository.create(values));
  }

  findPhoto(accommodationId: string, photoId: string): Promise<AccommodationPhoto | null> {
    return this.dataSource.getRepository(AccommodationPhoto).findOne({ where: { id: photoId, accommodationId } });
  }

  async deletePhoto(photoId: string): Promise<void> {
    await this.dataSource.getRepository(AccommodationPhoto).delete({ id: photoId });
  }

  async reorderPhotos(photoIds: string[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      for (const [index, id] of photoIds.entries()) {
        await manager.getRepository(AccommodationPhoto).update({ id }, { sortOrder: index });
      }
    });
  }

  listUnits(accommodationId: string): Promise<AccommodationUnit[]> {
    return this.dataSource
      .getRepository(AccommodationUnit)
      .find({ where: { accommodationId }, order: { basePriceCents: 'ASC', name: 'ASC' } });
  }

  findOwnedUnit(unitId: string, partnerId: string, manager?: EntityManager): Promise<AccommodationUnit | null> {
    return this.manager(manager)
      .getRepository(AccommodationUnit)
      .createQueryBuilder('unit')
      .innerJoin('unit.accommodation', 'accommodation')
      .where('unit.id = :unitId', { unitId })
      .andWhere('accommodation.partnerId = :partnerId', { partnerId })
      .andWhere('accommodation.deletedAt IS NULL')
      .getOne();
  }

  findActiveUnit(accommodationId: string, unitId: string): Promise<AccommodationUnit | null> {
    return this.dataSource
      .getRepository(AccommodationUnit)
      .findOne({ where: { id: unitId, accommodationId, active: true } });
  }

  unitNameTaken(accommodationId: string, name: string, exceptId?: string, manager?: EntityManager): Promise<boolean> {
    return this.manager(manager)
      .getRepository(AccommodationUnit)
      .createQueryBuilder('unit')
      .where('unit.accommodationId = :accommodationId AND LOWER(unit.name) = LOWER(:name)', { accommodationId, name })
      .andWhere(exceptId ? 'unit.id <> :exceptId' : '1 = 1', { exceptId })
      .getExists();
  }

  saveUnit(unit: Partial<AccommodationUnit>, manager?: EntityManager): Promise<AccommodationUnit> {
    const repository = this.manager(manager).getRepository(AccommodationUnit);
    return repository.save(repository.create(unit));
  }

  async deleteUnit(unitId: string, manager?: EntityManager): Promise<void> {
    await this.manager(manager).getRepository(AccommodationUnit).delete({ id: unitId });
  }

  unitHasHistory(unitId: string, manager?: EntityManager): Promise<boolean> {
    return this.manager(manager).getRepository(ReservationItem).exists({ where: { unitId } });
  }

  unitHasFutureReservations(unitId: string, today: string, manager?: EntityManager): Promise<boolean> {
    return this.manager(manager)
      .getRepository(Availability)
      .exists({ where: { unitId, date: MoreThanOrEqual(today), reservedUnits: MoreThan(0) } });
  }

  async insertAvailability(rows: AvailabilitySeedRow[], manager?: EntityManager): Promise<void> {
    const target = this.manager(manager);
    for (let start = 0; start < rows.length; start += 200) {
      await target
        .createQueryBuilder()
        .insert()
        .into(Availability)
        .values(rows.slice(start, start + 200))
        .orIgnore()
        .execute();
    }
  }

  async applyQuantity(unitId: string, quantity: number, fromDate: string, manager: EntityManager): Promise<number> {
    await manager
      .createQueryBuilder()
      .update(Availability)
      .set({ totalUnits: quantity })
      .where('unit_id = :unitId AND date >= :fromDate AND reserved_units <= :quantity', { unitId, quantity, fromDate })
      .execute();
    return manager
      .getRepository(Availability)
      .count({ where: { unitId, date: MoreThanOrEqual(fromDate), reservedUnits: MoreThan(quantity) } });
  }

  async updateAvailabilityRange(
    unitId: string,
    from: string,
    to: string,
    changes: { priceCents?: number | null; closed?: boolean },
    manager: EntityManager,
  ): Promise<number> {
    const result = await manager
      .createQueryBuilder()
      .update(Availability)
      .set(changes)
      .where('unit_id = :unitId AND date >= :from AND date <= :to', { unitId, from, to })
      .execute();
    return result.affected ?? 0;
  }

  findAvailability(unitIds: string[], from: string, toInclusive: string): Promise<Availability[]> {
    if (unitIds.length === 0) return Promise.resolve([]);
    return this.dataSource.getRepository(Availability).find({
      where: { unitId: In(unitIds), date: Between(from, toInclusive) },
      order: { date: 'ASC' },
    });
  }

  async recomputeMinPrice(accommodationId: string, manager?: EntityManager): Promise<number | null> {
    const target = this.manager(manager);
    const row = await target
      .getRepository(AccommodationUnit)
      .createQueryBuilder('unit')
      .select('MIN(unit.basePriceCents)', 'minPrice')
      .where('unit.accommodationId = :accommodationId AND unit.active = 1', { accommodationId })
      .getRawOne<{ minPrice: number | null }>();
    const minPrice = row?.minPrice === null || row?.minPrice === undefined ? null : Number(row.minPrice);
    await target.getRepository(Accommodation).update({ id: accommodationId }, { minPriceCents: minPrice });
    return minPrice;
  }
}
