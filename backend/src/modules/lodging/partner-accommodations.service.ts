import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AccommodationInput,
  ListingStatus,
  PartnerAccommodation,
  PartnerAccommodationPage,
  PhotoList,
  ReorderPhotosInput,
  SetAmenitiesInput,
  UpdateAccommodationInput,
  Photo,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { mapPage } from '../../common/pagination/paginate';
import { todayInSaoPaulo } from '../catalog/calendar';
import { toPhotoView } from '../catalog/catalog.mappers';
import { CatalogService } from '../catalog/catalog.service';
import { ApprovedPartner } from '../catalog/partner-access';
import { uniqueSlug } from '../catalog/slug';
import { ImageFile, ImageStorageService } from '../media/image-storage.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AccommodationsRepository } from './accommodations.repository';
import { Accommodation } from './entities/accommodation.entity';
import { toPartnerAccommodation, toPartnerAccommodationSummary } from './lodging.mappers';

export const MAX_LISTING_PHOTOS = 20;
const SUBMITTABLE: ListingStatus[] = ['draft', 'rejected'];

export const accommodationNotFound = () => notFound('Hospedagem não encontrada.');

@Injectable()
export class PartnerAccommodationsService {
  constructor(
    private readonly accommodationsRepository: AccommodationsRepository,
    private readonly catalogService: CatalogService,
    private readonly imageStorage: ImageStorageService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async list(
    partner: ApprovedPartner,
    status: ListingStatus | undefined,
    page: number,
    pageSize: number,
  ): Promise<PartnerAccommodationPage> {
    const result = await this.accommodationsRepository.listByPartner(partner.id, status, page, pageSize);
    const photos = await this.accommodationsRepository.findPhotosFor(result.data.map((item) => item.id));
    const covers = new Map<string, Photo>();
    for (const photo of photos) {
      if (!covers.has(photo.accommodationId)) covers.set(photo.accommodationId, toPhotoView(photo));
    }
    return mapPage(result, (item) => toPartnerAccommodationSummary(item, covers.get(item.id) ?? null));
  }

  async get(partner: ApprovedPartner, id: string): Promise<PartnerAccommodation> {
    return toPartnerAccommodation(await this.requireDetailed(partner.id, id));
  }

  async create(partner: ApprovedPartner, input: AccommodationInput): Promise<PartnerAccommodation> {
    await this.requireDestination(input.destinationId);
    await this.catalogService.requireCategory(input.categoryId, 'accommodation');
    const amenities = await this.catalogService.requireAmenities(input.amenityIds ?? []);
    const slug = await uniqueSlug(input.name, (candidate) => this.accommodationsRepository.slugTaken(candidate));
    const accommodation = this.accommodationsRepository.build({
      partnerId: partner.id,
      destinationId: input.destinationId,
      categoryId: input.categoryId,
      slug,
      name: input.name,
      summary: input.summary,
      description: input.description,
      address: input.address,
      houseRules: input.houseRules ?? null,
      checkInTime: input.checkInTime,
      checkOutTime: input.checkOutTime,
      cancellationPolicy: input.cancellationPolicy,
      status: 'draft',
      rejectionReason: null,
      minPriceCents: null,
    });
    accommodation.amenities = amenities;
    const saved = await this.accommodationsRepository.save(accommodation);
    return this.get(partner, saved.id);
  }

  async update(partner: ApprovedPartner, id: string, input: UpdateAccommodationInput): Promise<PartnerAccommodation> {
    const accommodation = await this.requireOwned(partner.id, id);
    if (input.destinationId !== undefined) await this.requireDestination(input.destinationId);
    if (input.categoryId !== undefined) await this.catalogService.requireCategory(input.categoryId, 'accommodation');
    const fields: Array<keyof UpdateAccommodationInput> = [
      'destinationId',
      'categoryId',
      'name',
      'summary',
      'description',
      'address',
      'houseRules',
      'checkInTime',
      'checkOutTime',
      'cancellationPolicy',
    ];
    for (const field of fields) {
      if (input[field] !== undefined) Object.assign(accommodation, { [field]: input[field] });
    }
    await this.accommodationsRepository.save(accommodation);
    return this.get(partner, id);
  }

  async setAmenities(partner: ApprovedPartner, id: string, input: SetAmenitiesInput): Promise<PartnerAccommodation> {
    const accommodation = await this.requireOwned(partner.id, id);
    const amenities = await this.catalogService.requireAmenities(input.amenityIds);
    await this.accommodationsRepository.replaceAmenities(accommodation, amenities);
    return this.get(partner, id);
  }

  async remove(partner: ApprovedPartner, id: string): Promise<void> {
    await this.requireOwned(partner.id, id);
    if (await this.accommodationsRepository.hasFutureActiveReservations(id, todayInSaoPaulo())) {
      throw new DomainException(
        'CONFLICT',
        'Esta hospedagem tem reservas futuras ativas. Conclua ou cancele as reservas antes de excluir.',
        HttpStatus.CONFLICT,
      );
    }
    await this.accommodationsRepository.softDelete(id);
  }

  async submit(partner: ApprovedPartner, id: string): Promise<PartnerAccommodation> {
    const accommodation = await this.requireDetailed(partner.id, id);
    if (!SUBMITTABLE.includes(accommodation.status as ListingStatus)) {
      throw new DomainException(
        'LISTING_NOT_EDITABLE',
        'Só é possível enviar para análise anúncios em rascunho ou recusados.',
        HttpStatus.CONFLICT,
      );
    }
    if (!(accommodation.units ?? []).some((unit) => unit.active)) {
      throw new DomainException(
        'LISTING_NOT_EDITABLE',
        'Cadastre pelo menos uma acomodação ativa antes de enviar para análise.',
        HttpStatus.CONFLICT,
      );
    }
    accommodation.status = 'pending_review';
    accommodation.rejectionReason = null;
    await this.accommodationsRepository.save(accommodation);
    await this.notificationsService.notifyAdmins({
      type: 'system',
      title: 'Hospedagem aguardando análise',
      body: `${partner.tradeName} enviou "${accommodation.name}" para aprovação.`,
      link: '/admin/anuncios',
    });
    return this.get(partner, id);
  }

  async listPhotos(partner: ApprovedPartner, id: string): Promise<PhotoList> {
    await this.requireOwned(partner.id, id);
    const photos = await this.accommodationsRepository.listPhotos(id);
    return { data: photos.map(toPhotoView) };
  }

  async addPhoto(partner: ApprovedPartner, id: string, file: ImageFile | undefined, alt?: string): Promise<Photo> {
    const accommodation = await this.requireOwned(partner.id, id);
    const count = await this.accommodationsRepository.countPhotos(id);
    if (count >= MAX_LISTING_PHOTOS) {
      throw new DomainException(
        'UPLOAD_INVALID',
        `Cada anúncio pode ter no máximo ${MAX_LISTING_PHOTOS} fotos.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const url = await this.imageStorage.save(file, 'accommodations');
    const photo = await this.accommodationsRepository.addPhoto({
      accommodationId: id,
      url,
      alt: alt?.trim() || accommodation.name,
      sortOrder: count,
    });
    return toPhotoView(photo);
  }

  async removePhoto(partner: ApprovedPartner, id: string, photoId: string): Promise<void> {
    await this.requireOwned(partner.id, id);
    const photo = await this.accommodationsRepository.findPhoto(id, photoId);
    if (!photo) throw notFound('Foto não encontrada.');
    await this.accommodationsRepository.deletePhoto(photoId);
    await this.imageStorage.remove(photo.url);
  }

  async reorderPhotos(partner: ApprovedPartner, id: string, input: ReorderPhotosInput): Promise<PhotoList> {
    await this.requireOwned(partner.id, id);
    const photos = await this.accommodationsRepository.listPhotos(id);
    const current = new Set(photos.map((photo) => photo.id));
    const requested = new Set(input.photoIds);
    if (requested.size !== input.photoIds.length || requested.size !== current.size || [...requested].some((photoId) => !current.has(photoId))) {
      throw new DomainException('VALIDATION_FAILED', 'Envie a lista completa das fotos do anúncio, sem repetições.', HttpStatus.BAD_REQUEST, [
        { field: 'photoIds', message: 'Lista de fotos inválida' },
      ]);
    }
    await this.accommodationsRepository.reorderPhotos(input.photoIds);
    return this.listPhotos(partner, id);
  }

  async requireOwned(partnerId: string, id: string): Promise<Accommodation> {
    const accommodation = await this.accommodationsRepository.findOwned(id, partnerId);
    if (!accommodation) throw accommodationNotFound();
    return accommodation;
  }

  private async requireDetailed(partnerId: string, id: string): Promise<Accommodation> {
    const accommodation = await this.accommodationsRepository.findDetailed(id, partnerId);
    if (!accommodation) throw accommodationNotFound();
    return accommodation;
  }

  private async requireDestination(destinationId: string): Promise<void> {
    const destination = await this.accommodationsRepository.findDestination(destinationId);
    if (!destination) {
      throw new DomainException('VALIDATION_FAILED', 'Escolha um destino válido.', HttpStatus.BAD_REQUEST, [
        { field: 'destinationId', message: 'Destino inválido' },
      ]);
    }
  }
}
