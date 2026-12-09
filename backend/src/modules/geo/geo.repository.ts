import { Injectable } from '@nestjs/common';
import { DestinationStatus, Paginated } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { escapeLike } from '../lodging/accommodation-search';
import { DestinationPhoto } from './entities/destination-photo.entity';
import { Destination } from './entities/destination.entity';
import { PointOfInterest } from './entities/point-of-interest.entity';
import { Region } from './entities/region.entity';

export interface RegionWithCounts {
  region: Region;
  destinationCount: number;
  featuredDestinationCount: number;
}

export interface DestinationFilters {
  region?: string;
  q?: string;
  featured?: boolean;
  category?: string;
  status?: DestinationStatus;
}

export interface ListingCounts {
  accommodations: number;
  experiences: number;
}

@Injectable()
export class GeoRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listRegions(code?: string): Promise<RegionWithCounts[]> {
    const query = this.dataSource
      .getRepository(Region)
      .createQueryBuilder('region')
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(*)')
            .from(Destination, 'destination')
            .where("destination.region_code = region.code AND destination.status = 'published'"),
        'destination_count',
      )
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(*)')
            .from(Destination, 'featured')
            .where("featured.region_code = region.code AND featured.status = 'published' AND featured.is_featured = 1"),
        'featured_count',
      )
      .orderBy('region.sortOrder', 'ASC')
      .addOrderBy('region.name', 'ASC');
    if (code) query.where('region.code = :code', { code });
    const { entities, raw } = await query.getRawAndEntities<{ region_code: string; destination_count: number; featured_count: number }>();
    const counts = new Map(raw.map((row) => [row.region_code, row]));
    return entities.map((region) => ({
      region,
      destinationCount: Number(counts.get(region.code)?.destination_count ?? 0),
      featuredDestinationCount: Number(counts.get(region.code)?.featured_count ?? 0),
    }));
  }

  findRegion(code: string): Promise<Region | null> {
    return this.dataSource.getRepository(Region).findOne({ where: { code } });
  }

  saveRegion(region: Region): Promise<Region> {
    return this.dataSource.getRepository(Region).save(region);
  }

  listDestinations(filters: DestinationFilters, page: number, pageSize: number): Promise<Paginated<Destination>> {
    const query = this.dataSource
      .getRepository(Destination)
      .createQueryBuilder('destination')
      .innerJoinAndSelect('destination.region', 'region')
      .leftJoinAndSelect('destination.category', 'category')
      .orderBy('destination.isFeatured', 'DESC')
      .addOrderBy('destination.name', 'ASC')
      .addOrderBy('destination.id', 'ASC');
    if (filters.status) query.andWhere('destination.status = :status', { status: filters.status });
    if (filters.region) query.andWhere('destination.regionCode = :region', { region: filters.region });
    if (filters.featured !== undefined) query.andWhere('destination.isFeatured = :featured', { featured: filters.featured ? 1 : 0 });
    if (filters.category) query.andWhere('category.slug = :category', { category: filters.category });
    if (filters.q) {
      query.andWhere("(destination.name LIKE :q ESCAPE '\\' OR destination.municipality LIKE :q ESCAPE '\\')", {
        q: `%${escapeLike(filters.q)}%`,
      });
    }
    return paginate(query, page, pageSize);
  }

  async listingCounts(destinationIds: string[]): Promise<Map<string, ListingCounts>> {
    const result = new Map<string, ListingCounts>();
    if (destinationIds.length === 0) return result;
    const params: Record<string, string> = {};
    const list = destinationIds
      .map((id, index) => {
        params[`id${index}`] = id;
        return `@id${index}`;
      })
      .join(', ');
    const rows = (await this.dataSource.query(
      [
        'SELECT d.id AS id,',
        "(SELECT COUNT(*) FROM accommodation a JOIN partner_profile p ON p.id = a.partner_id WHERE a.destination_id = d.id AND a.status = 'published' AND a.deleted_at IS NULL AND p.status = 'approved') AS accommodations,",
        "(SELECT COUNT(*) FROM experience e JOIN partner_profile p ON p.id = e.partner_id WHERE e.destination_id = d.id AND e.status = 'published' AND e.deleted_at IS NULL AND p.status = 'approved') AS experiences",
        `FROM destination d WHERE d.id IN (${list})`,
      ].join(' '),
      [params],
    )) as Array<{ id: string; accommodations: number; experiences: number }>;
    for (const row of rows) {
      result.set(row.id, { accommodations: Number(row.accommodations), experiences: Number(row.experiences) });
    }
    return result;
  }

  findDestinationBySlug(slug: string, status?: DestinationStatus): Promise<Destination | null> {
    const query = this.detailedQuery().where('destination.slug = :slug', { slug });
    if (status) query.andWhere('destination.status = :status', { status });
    return query.getOne();
  }

  findDestination(id: string): Promise<Destination | null> {
    return this.detailedQuery().where('destination.id = :id', { id }).getOne();
  }

  findDestinationRecord(id: string): Promise<Destination | null> {
    return this.dataSource.getRepository(Destination).findOne({ where: { id } });
  }

  destinationSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
    return this.dataSource
      .getRepository(Destination)
      .createQueryBuilder('destination')
      .where('destination.slug = :slug', { slug })
      .andWhere(exceptId ? 'destination.id <> :exceptId' : '1 = 1', { exceptId })
      .getExists();
  }

  saveDestination(destination: Partial<Destination>): Promise<Destination> {
    const repository = this.dataSource.getRepository(Destination);
    return repository.save(repository.create(destination));
  }

  listPhotos(destinationId: string): Promise<DestinationPhoto[]> {
    return this.dataSource
      .getRepository(DestinationPhoto)
      .find({ where: { destinationId }, order: { sortOrder: 'ASC', id: 'ASC' } });
  }

  addPhoto(values: Partial<DestinationPhoto>): Promise<DestinationPhoto> {
    const repository = this.dataSource.getRepository(DestinationPhoto);
    return repository.save(repository.create(values));
  }

  findPhoto(destinationId: string, photoId: string): Promise<DestinationPhoto | null> {
    return this.dataSource.getRepository(DestinationPhoto).findOne({ where: { id: photoId, destinationId } });
  }

  async deletePhoto(photoId: string): Promise<void> {
    await this.dataSource.getRepository(DestinationPhoto).delete({ id: photoId });
  }

  async reorderPhotos(photoIds: string[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      for (const [index, id] of photoIds.entries()) {
        await manager.getRepository(DestinationPhoto).update({ id }, { sortOrder: index });
      }
    });
  }

  findPoint(destinationId: string, pointId: string): Promise<PointOfInterest | null> {
    return this.dataSource.getRepository(PointOfInterest).findOne({ where: { id: pointId, destinationId } });
  }

  pointNameTaken(destinationId: string, name: string, exceptId?: string): Promise<boolean> {
    return this.dataSource
      .getRepository(PointOfInterest)
      .createQueryBuilder('point')
      .where('point.destinationId = :destinationId AND LOWER(point.name) = LOWER(:name)', { destinationId, name })
      .andWhere(exceptId ? 'point.id <> :exceptId' : '1 = 1', { exceptId })
      .getExists();
  }

  savePoint(point: Partial<PointOfInterest>): Promise<PointOfInterest> {
    const repository = this.dataSource.getRepository(PointOfInterest);
    return repository.save(repository.create(point));
  }

  async deletePoint(pointId: string): Promise<void> {
    await this.dataSource.getRepository(PointOfInterest).delete({ id: pointId });
  }

  private detailedQuery() {
    return this.dataSource
      .getRepository(Destination)
      .createQueryBuilder('destination')
      .innerJoinAndSelect('destination.region', 'region')
      .leftJoinAndSelect('destination.category', 'category')
      .leftJoinAndSelect('destination.photos', 'photo')
      .leftJoinAndSelect('destination.pointsOfInterest', 'point');
  }
}
