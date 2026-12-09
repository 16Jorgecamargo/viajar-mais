import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminDestination,
  AdminDestinationListQuery,
  CreateDestinationInput,
  DestinationCard,
  DestinationDetail,
  DestinationListQuery,
  DestinationPage,
  DestinationStatus,
  Photo,
  PhotoList,
  PointOfInterest as PointOfInterestView,
  PointOfInterestInput,
  Region as RegionView,
  RegionList,
  ReorderPhotosInput,
  TOP_LISTINGS_PER_DESTINATION,
  UpdateDestinationInput,
  UpdatePointOfInterestInput,
  UpdateRegionInput,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { toIso } from '../catalog/calendar';
import { sortByName, sortPhotos, toCategoryRef, toPhotoView } from '../catalog/catalog.mappers';
import { CatalogService } from '../catalog/catalog.service';
import { uniqueSlug } from '../catalog/slug';
import { ExperiencesService } from '../experiences/experiences.service';
import { AccommodationsService } from '../lodging/accommodations.service';
import { ImageFile, ImageStorageService } from '../media/image-storage.service';
import { MAX_LISTING_PHOTOS } from '../lodging/partner-accommodations.service';
import { Destination } from './entities/destination.entity';
import { PointOfInterest } from './entities/point-of-interest.entity';
import { DestinationFilters, GeoRepository, ListingCounts, RegionWithCounts } from './geo.repository';

const destinationNotFound = () => notFound('Destino não encontrado.');

function toRegionView(entry: RegionWithCounts): RegionView {
  return {
    code: entry.region.code,
    name: entry.region.name,
    description: entry.region.description,
    outlinePath: entry.region.outlinePath,
    color: entry.region.color,
    sortOrder: entry.region.sortOrder,
    destinationCount: entry.destinationCount,
    featuredDestinationCount: entry.featuredDestinationCount,
  };
}

function toPointView(point: PointOfInterest): PointOfInterestView {
  return { id: point.id, name: point.name, description: point.description, kind: point.kind };
}

function toDestinationCard(destination: Destination, counts: ListingCounts | undefined): DestinationCard {
  return {
    id: destination.id,
    slug: destination.slug,
    name: destination.name,
    municipality: destination.municipality,
    state: destination.state,
    region: { code: destination.region.code, name: destination.region.name },
    category: destination.category ? toCategoryRef(destination.category) : null,
    summary: destination.summary,
    coverImage: destination.coverImage,
    isFeatured: Boolean(destination.isFeatured),
    mapX: destination.mapX,
    mapY: destination.mapY,
    status: destination.status as DestinationStatus,
    accommodationCount: counts?.accommodations ?? 0,
    experienceCount: counts?.experiences ?? 0,
  };
}

@Injectable()
export class GeoService {
  constructor(
    private readonly geoRepository: GeoRepository,
    private readonly catalogService: CatalogService,
    private readonly accommodationsService: AccommodationsService,
    private readonly experiencesService: ExperiencesService,
    private readonly imageStorage: ImageStorageService,
  ) {}

  async listRegions(): Promise<RegionList> {
    const regions = await this.geoRepository.listRegions();
    return { data: regions.map(toRegionView) };
  }

  async getRegion(code: string): Promise<RegionView> {
    const [region] = await this.geoRepository.listRegions(code);
    if (!region) throw notFound('Região não encontrada.');
    return toRegionView(region);
  }

  async updateRegion(code: string, input: UpdateRegionInput): Promise<RegionView> {
    const region = await this.geoRepository.findRegion(code);
    if (!region) throw notFound('Região não encontrada.');
    if (input.description !== undefined) region.description = input.description;
    if (input.color !== undefined) region.color = input.color.toUpperCase();
    await this.geoRepository.saveRegion(region);
    return this.getRegion(code);
  }

  listPublishedDestinations(query: DestinationListQuery): Promise<DestinationPage> {
    return this.listDestinations({ ...query, status: 'published' }, query.page, query.pageSize);
  }

  listAllDestinations(query: AdminDestinationListQuery): Promise<DestinationPage> {
    return this.listDestinations(query, query.page, query.pageSize);
  }

  async publicDestination(slug: string): Promise<DestinationDetail> {
    const destination = await this.geoRepository.findDestinationBySlug(slug, 'published');
    if (!destination) throw destinationNotFound();
    const [counts, accommodations, experiences] = await Promise.all([
      this.geoRepository.listingCounts([destination.id]),
      this.accommodationsService.list({
        destination: destination.slug,
        sort: 'rating',
        page: 1,
        pageSize: TOP_LISTINGS_PER_DESTINATION,
      }),
      this.experiencesService.list({
        destination: destination.slug,
        sort: 'rating',
        page: 1,
        pageSize: TOP_LISTINGS_PER_DESTINATION,
      }),
    ]);
    return {
      ...toDestinationCard(destination, counts.get(destination.id)),
      description: destination.description,
      travelTips: destination.travelTips,
      bestSeason: destination.bestSeason,
      photos: sortPhotos(destination.photos).map(toPhotoView),
      pointsOfInterest: sortByName(destination.pointsOfInterest).map(toPointView),
      topAccommodations: accommodations.data,
      topExperiences: experiences.data,
    };
  }

  async adminDestination(id: string): Promise<AdminDestination> {
    const destination = await this.geoRepository.findDestination(id);
    if (!destination) throw destinationNotFound();
    const counts = await this.geoRepository.listingCounts([destination.id]);
    return {
      ...toDestinationCard(destination, counts.get(destination.id)),
      description: destination.description,
      travelTips: destination.travelTips,
      bestSeason: destination.bestSeason,
      photos: sortPhotos(destination.photos).map(toPhotoView),
      pointsOfInterest: sortByName(destination.pointsOfInterest).map(toPointView),
      updatedAt: toIso(destination.updatedAt),
    };
  }

  async createDestination(input: CreateDestinationInput): Promise<AdminDestination> {
    await this.requireRegion(input.regionCode);
    if (input.categoryId) await this.catalogService.requireCategory(input.categoryId, 'destination');
    if (input.slug && (await this.geoRepository.destinationSlugTaken(input.slug))) throw this.slugConflict();
    const slug = input.slug ?? (await uniqueSlug(input.name, (candidate) => this.geoRepository.destinationSlugTaken(candidate)));
    const saved = await this.geoRepository.saveDestination({
      slug,
      name: input.name,
      municipality: input.municipality,
      state: 'PR',
      regionCode: input.regionCode,
      categoryId: input.categoryId ?? null,
      summary: input.summary ?? null,
      description: input.description ?? null,
      travelTips: input.travelTips ?? null,
      bestSeason: input.bestSeason ?? null,
      coverImage: input.coverImage ?? null,
      mapX: input.mapX ?? null,
      mapY: input.mapY ?? null,
      isFeatured: false,
      status: 'draft',
    });
    return this.adminDestination(saved.id);
  }

  async updateDestination(id: string, input: UpdateDestinationInput): Promise<AdminDestination> {
    const destination = await this.requireDestinationRecord(id);
    if (input.regionCode !== undefined) await this.requireRegion(input.regionCode);
    if (input.categoryId) await this.catalogService.requireCategory(input.categoryId, 'destination');
    if (input.slug !== undefined && (await this.geoRepository.destinationSlugTaken(input.slug, id))) throw this.slugConflict();
    const fields: Array<keyof UpdateDestinationInput> = [
      'slug',
      'name',
      'municipality',
      'regionCode',
      'categoryId',
      'summary',
      'description',
      'travelTips',
      'bestSeason',
      'coverImage',
      'mapX',
      'mapY',
    ];
    for (const field of fields) {
      if (input[field] !== undefined) Object.assign(destination, { [field]: input[field] });
    }
    await this.geoRepository.saveDestination(destination);
    return this.adminDestination(id);
  }

  async setStatus(id: string, status: DestinationStatus): Promise<AdminDestination> {
    const destination = await this.requireDestinationRecord(id);
    destination.status = status;
    if (status === 'draft') destination.isFeatured = false;
    await this.geoRepository.saveDestination(destination);
    return this.adminDestination(id);
  }

  async setFeatured(id: string, featured: boolean): Promise<AdminDestination> {
    const destination = await this.requireDestinationRecord(id);
    if (featured && destination.status !== 'published') {
      throw new DomainException('CONFLICT', 'Publique o destino antes de colocá-lo em destaque.', HttpStatus.CONFLICT);
    }
    destination.isFeatured = featured;
    await this.geoRepository.saveDestination(destination);
    return this.adminDestination(id);
  }

  async addPhoto(id: string, file: ImageFile | undefined, alt?: string): Promise<Photo> {
    const destination = await this.requireDestinationRecord(id);
    const photos = await this.geoRepository.listPhotos(id);
    if (photos.length >= MAX_LISTING_PHOTOS) {
      throw new DomainException('UPLOAD_INVALID', `Cada destino pode ter no máximo ${MAX_LISTING_PHOTOS} fotos.`, HttpStatus.BAD_REQUEST);
    }
    const url = await this.imageStorage.save(file, 'destinations');
    const photo = await this.geoRepository.addPhoto({
      destinationId: id,
      url,
      alt: alt?.trim() || destination.name,
      sortOrder: photos.length,
    });
    return toPhotoView(photo);
  }

  async removePhoto(id: string, photoId: string): Promise<void> {
    const destination = await this.requireDestinationRecord(id);
    const photo = await this.geoRepository.findPhoto(id, photoId);
    if (!photo) throw notFound('Foto não encontrada.');
    await this.geoRepository.deletePhoto(photoId);
    if (destination.coverImage === photo.url) {
      const remaining = await this.geoRepository.listPhotos(id);
      await this.geoRepository.saveDestination({ id, coverImage: remaining[0]?.url ?? null });
    }
    await this.imageStorage.remove(photo.url);
  }

  async reorderPhotos(id: string, input: ReorderPhotosInput): Promise<PhotoList> {
    await this.requireDestinationRecord(id);
    const photos = await this.geoRepository.listPhotos(id);
    const current = new Set(photos.map((photo) => photo.id));
    const requested = new Set(input.photoIds);
    if (requested.size !== input.photoIds.length || requested.size !== current.size || [...requested].some((photoId) => !current.has(photoId))) {
      throw new DomainException('VALIDATION_FAILED', 'Envie a lista completa das fotos do destino, sem repetições.', HttpStatus.BAD_REQUEST, [
        { field: 'photoIds', message: 'Lista de fotos inválida' },
      ]);
    }
    await this.geoRepository.reorderPhotos(input.photoIds);
    const ordered = await this.geoRepository.listPhotos(id);
    return { data: ordered.map(toPhotoView) };
  }

  async addPoint(id: string, input: PointOfInterestInput): Promise<PointOfInterestView> {
    await this.requireDestinationRecord(id);
    if (await this.geoRepository.pointNameTaken(id, input.name)) throw this.pointConflict();
    const point = await this.geoRepository.savePoint({
      destinationId: id,
      name: input.name,
      description: input.description ?? null,
      kind: input.kind,
    });
    return toPointView(point);
  }

  async updatePoint(id: string, pointId: string, input: UpdatePointOfInterestInput): Promise<PointOfInterestView> {
    const point = await this.geoRepository.findPoint(id, pointId);
    if (!point) throw notFound('Ponto de interesse não encontrado.');
    if (input.name !== undefined && (await this.geoRepository.pointNameTaken(id, input.name, pointId))) throw this.pointConflict();
    if (input.name !== undefined) point.name = input.name;
    if (input.description !== undefined) point.description = input.description;
    if (input.kind !== undefined) point.kind = input.kind;
    return toPointView(await this.geoRepository.savePoint(point));
  }

  async removePoint(id: string, pointId: string): Promise<void> {
    const point = await this.geoRepository.findPoint(id, pointId);
    if (!point) throw notFound('Ponto de interesse não encontrado.');
    await this.geoRepository.deletePoint(pointId);
  }

  private async listDestinations(filters: DestinationFilters, page: number, pageSize: number): Promise<DestinationPage> {
    const result = await this.geoRepository.listDestinations(filters, page, pageSize);
    const counts = await this.geoRepository.listingCounts(result.data.map((destination) => destination.id));
    return {
      data: result.data.map((destination) => toDestinationCard(destination, counts.get(destination.id))),
      meta: buildPaginationMeta(page, pageSize, result.meta.total),
    };
  }

  private async requireDestinationRecord(id: string): Promise<Destination> {
    const destination = await this.geoRepository.findDestinationRecord(id);
    if (!destination) throw destinationNotFound();
    return destination;
  }

  private async requireRegion(code: string): Promise<void> {
    if (!(await this.geoRepository.findRegion(code))) {
      throw new DomainException('VALIDATION_FAILED', 'Escolha uma região válida.', HttpStatus.BAD_REQUEST, [
        { field: 'regionCode', message: 'Região inválida' },
      ]);
    }
  }

  private slugConflict() {
    return new DomainException('CONFLICT', 'Já existe um destino com este identificador (slug).', HttpStatus.CONFLICT);
  }

  private pointConflict() {
    return new DomainException('CONFLICT', 'Este destino já tem um ponto de interesse com este nome.', HttpStatus.CONFLICT);
  }
}
