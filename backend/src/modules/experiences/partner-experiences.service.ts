import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ExperienceInput,
  ListingStatus,
  PartnerExperience,
  PartnerExperiencePage,
  Photo,
  PhotoList,
  ReorderPhotosInput,
  UpdateExperienceInput,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { mapPage } from '../../common/pagination/paginate';
import { toPhotoView } from '../catalog/catalog.mappers';
import { CatalogService } from '../catalog/catalog.service';
import { ApprovedPartner } from '../catalog/partner-access';
import { uniqueSlug } from '../catalog/slug';
import { MAX_LISTING_PHOTOS } from '../lodging/partner-accommodations.service';
import { ImageFile, ImageStorageService } from '../media/image-storage.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Experience } from './entities/experience.entity';
import { ExperiencesRepository } from './experiences.repository';
import { toPartnerExperience, toPartnerExperienceSummary } from './experiences.mappers';

const SUBMITTABLE: ListingStatus[] = ['draft', 'rejected'];

export const experienceNotFound = () => notFound('Experiência não encontrada.');

@Injectable()
export class PartnerExperiencesService {
  constructor(
    private readonly experiencesRepository: ExperiencesRepository,
    private readonly catalogService: CatalogService,
    private readonly imageStorage: ImageStorageService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async list(
    partner: ApprovedPartner,
    status: ListingStatus | undefined,
    page: number,
    pageSize: number,
  ): Promise<PartnerExperiencePage> {
    const result = await this.experiencesRepository.listByPartner(partner.id, status, page, pageSize, new Date());
    const photos = await this.experiencesRepository.findPhotosFor(result.data.map((item) => item.id));
    const covers = new Map<string, Photo>();
    for (const photo of photos) {
      if (!covers.has(photo.experienceId)) covers.set(photo.experienceId, toPhotoView(photo));
    }
    return mapPage(result, (item) => toPartnerExperienceSummary(item, covers.get(item.id) ?? null));
  }

  async get(partner: ApprovedPartner, id: string): Promise<PartnerExperience> {
    const experience = await this.experiencesRepository.findDetailed(id, partner.id);
    if (!experience) throw experienceNotFound();
    return toPartnerExperience(experience);
  }

  async create(partner: ApprovedPartner, input: ExperienceInput): Promise<PartnerExperience> {
    await this.requireDestination(input.destinationId);
    await this.catalogService.requireCategory(input.categoryId, 'experience');
    const slug = await uniqueSlug(input.name, (candidate) => this.experiencesRepository.slugTaken(candidate));
    const saved = await this.experiencesRepository.save(
      this.experiencesRepository.build({
        partnerId: partner.id,
        destinationId: input.destinationId,
        categoryId: input.categoryId,
        slug,
        name: input.name,
        summary: input.summary,
        description: input.description,
        meetingPoint: input.meetingPoint,
        durationMinutes: input.durationMinutes,
        pricePerPersonCents: input.pricePerPersonCents,
        maxCapacity: input.maxCapacity,
        minAge: input.minAge,
        included: input.included ?? null,
        cancellationPolicy: input.cancellationPolicy,
        status: 'draft',
        rejectionReason: null,
      }),
    );
    return this.get(partner, saved.id);
  }

  async update(partner: ApprovedPartner, id: string, input: UpdateExperienceInput): Promise<PartnerExperience> {
    const experience = await this.requireOwned(partner.id, id);
    if (input.destinationId !== undefined) await this.requireDestination(input.destinationId);
    if (input.categoryId !== undefined) await this.catalogService.requireCategory(input.categoryId, 'experience');
    const fields: Array<keyof UpdateExperienceInput> = [
      'destinationId',
      'categoryId',
      'name',
      'summary',
      'description',
      'meetingPoint',
      'durationMinutes',
      'pricePerPersonCents',
      'maxCapacity',
      'minAge',
      'included',
      'cancellationPolicy',
    ];
    for (const field of fields) {
      if (input[field] !== undefined) Object.assign(experience, { [field]: input[field] });
    }
    await this.experiencesRepository.save(experience);
    return this.get(partner, id);
  }

  async remove(partner: ApprovedPartner, id: string): Promise<void> {
    await this.requireOwned(partner.id, id);
    if (await this.experiencesRepository.hasFutureReservedSessions(id, new Date())) {
      throw new DomainException(
        'CONFLICT',
        'Esta experiência tem sessões futuras com participantes. Cancele as reservas antes de excluir.',
        HttpStatus.CONFLICT,
      );
    }
    await this.experiencesRepository.softDelete(id);
  }

  async submit(partner: ApprovedPartner, id: string): Promise<PartnerExperience> {
    const experience = await this.requireOwned(partner.id, id);
    if (!SUBMITTABLE.includes(experience.status as ListingStatus)) {
      throw new DomainException(
        'LISTING_NOT_EDITABLE',
        'Só é possível enviar para análise anúncios em rascunho ou recusados.',
        HttpStatus.CONFLICT,
      );
    }
    experience.status = 'pending_review';
    experience.rejectionReason = null;
    await this.experiencesRepository.save(experience);
    await this.notificationsService.notifyAdmins({
      type: 'system',
      title: 'Experiência aguardando análise',
      body: `${partner.tradeName} enviou "${experience.name}" para aprovação.`,
      link: '/admin/anuncios',
    });
    return this.get(partner, id);
  }

  async listPhotos(partner: ApprovedPartner, id: string): Promise<PhotoList> {
    await this.requireOwned(partner.id, id);
    const photos = await this.experiencesRepository.listPhotos(id);
    return { data: photos.map(toPhotoView) };
  }

  async addPhoto(partner: ApprovedPartner, id: string, file: ImageFile | undefined, alt?: string): Promise<Photo> {
    const experience = await this.requireOwned(partner.id, id);
    const count = await this.experiencesRepository.countPhotos(id);
    if (count >= MAX_LISTING_PHOTOS) {
      throw new DomainException(
        'UPLOAD_INVALID',
        `Cada anúncio pode ter no máximo ${MAX_LISTING_PHOTOS} fotos.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const url = await this.imageStorage.save(file, 'experiences');
    const photo = await this.experiencesRepository.addPhoto({
      experienceId: id,
      url,
      alt: alt?.trim() || experience.name,
      sortOrder: count,
    });
    return toPhotoView(photo);
  }

  async removePhoto(partner: ApprovedPartner, id: string, photoId: string): Promise<void> {
    await this.requireOwned(partner.id, id);
    const photo = await this.experiencesRepository.findPhoto(id, photoId);
    if (!photo) throw notFound('Foto não encontrada.');
    await this.experiencesRepository.deletePhoto(photoId);
    await this.imageStorage.remove(photo.url);
  }

  async reorderPhotos(partner: ApprovedPartner, id: string, input: ReorderPhotosInput): Promise<PhotoList> {
    await this.requireOwned(partner.id, id);
    const photos = await this.experiencesRepository.listPhotos(id);
    const current = new Set(photos.map((photo) => photo.id));
    const requested = new Set(input.photoIds);
    if (requested.size !== input.photoIds.length || requested.size !== current.size || [...requested].some((photoId) => !current.has(photoId))) {
      throw new DomainException('VALIDATION_FAILED', 'Envie a lista completa das fotos do anúncio, sem repetições.', HttpStatus.BAD_REQUEST, [
        { field: 'photoIds', message: 'Lista de fotos inválida' },
      ]);
    }
    await this.experiencesRepository.reorderPhotos(input.photoIds);
    return this.listPhotos(partner, id);
  }

  async requireOwned(partnerId: string, id: string): Promise<Experience> {
    const experience = await this.experiencesRepository.findOwned(id, partnerId);
    if (!experience) throw experienceNotFound();
    return experience;
  }

  private async requireDestination(destinationId: string): Promise<void> {
    const destination = await this.experiencesRepository.findDestination(destinationId);
    if (!destination) {
      throw new DomainException('VALIDATION_FAILED', 'Escolha um destino válido.', HttpStatus.BAD_REQUEST, [
        { field: 'destinationId', message: 'Destino inválido' },
      ]);
    }
  }
}
