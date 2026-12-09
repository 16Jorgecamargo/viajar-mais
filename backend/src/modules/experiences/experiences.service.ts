import { Injectable } from '@nestjs/common';
import {
  CancellationPolicy,
  ExperienceDetail,
  ExperienceListQuery,
  ExperiencePage,
  UPCOMING_SESSION_DAYS,
} from '@viajar/contracts';
import { notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { sortPhotos, toCategoryRef, toPhotoView } from '../catalog/catalog.mappers';
import { ExperienceSearchRepository } from './experience-search.repository';
import { ExperiencesRepository } from './experiences.repository';
import { toExperienceCard, toPublicSession } from './experiences.mappers';

@Injectable()
export class ExperiencesService {
  constructor(
    private readonly searchRepository: ExperienceSearchRepository,
    private readonly experiencesRepository: ExperiencesRepository,
  ) {}

  async list(query: ExperienceListQuery): Promise<ExperiencePage> {
    const result = await this.searchRepository.search(query);
    const covers = await this.searchRepository.coverPhotos(result.rows.map((row) => row.id));
    return {
      data: result.rows.map((row) => {
        const cover = covers.get(row.id);
        return toExperienceCard(row, cover ? toPhotoView(cover) : null);
      }),
      meta: buildPaginationMeta(query.page, query.pageSize, result.total),
    };
  }

  async detail(slug: string): Promise<ExperienceDetail> {
    const experience = await this.experiencesRepository.findPublishedBySlug(slug);
    if (!experience) throw notFound('Experiência não encontrada.');
    const now = new Date();
    const sessions = await this.experiencesRepository.listSessions(
      experience.id,
      { start: now, end: new Date(now.getTime() + UPCOMING_SESSION_DAYS * 86_400_000) },
      'open',
    );
    return {
      id: experience.id,
      slug: experience.slug,
      name: experience.name,
      summary: experience.summary,
      description: experience.description,
      meetingPoint: experience.meetingPoint,
      durationMinutes: experience.durationMinutes,
      pricePerPersonCents: experience.pricePerPersonCents,
      maxCapacity: experience.maxCapacity,
      minAge: experience.minAge,
      included: experience.included,
      cancellationPolicy: experience.cancellationPolicy as CancellationPolicy,
      destination: { id: experience.destination.id, slug: experience.destination.slug, name: experience.destination.name },
      region: { code: experience.destination.region.code, name: experience.destination.region.name },
      category: toCategoryRef(experience.category),
      partner: { id: experience.partner.id, tradeName: experience.partner.tradeName },
      photos: sortPhotos(experience.photos).map(toPhotoView),
      rating: { average: Number(experience.ratingAvg), count: experience.ratingCount },
      bookingCount: experience.bookingCount,
      sessions: sessions.map((session) => toPublicSession(session, experience)),
    };
  }
}
