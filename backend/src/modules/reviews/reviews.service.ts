import { HttpStatus, Injectable } from '@nestjs/common';
import {
  CreateReviewInput,
  MessageResponse,
  Paginated,
  PendingReview,
  ReplyReviewInput,
  ReportReviewInput,
  ReportStatus,
  ResolveReviewReportInput,
  ReviewListQuery,
  ReviewReportListQuery,
  ReviewReportView,
  ReviewStatus,
  ReviewView,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { mapPage } from '../../common/pagination/paginate';
import { NotificationsService } from '../notifications/notifications.service';
import { Reservation } from '../reservations/entities/reservation.entity';
import { requiredIso, toIso } from '../reservations/view-helpers';
import { ReviewReport } from './entities/review-report.entity';
import { Review } from './entities/review.entity';
import { ReviewsRepository } from './reviews.repository';

function reviewListing(review: Review) {
  if (review.accommodation) {
    return { kind: 'lodging' as const, id: review.accommodation.id, name: review.accommodation.name, slug: review.accommodation.slug };
  }
  const experience = review.experience;
  return {
    kind: 'experience' as const,
    id: experience?.id ?? (review.experienceId as string),
    name: experience?.name ?? '',
    slug: experience?.slug ?? '',
  };
}

export function toReviewView(review: Review): ReviewView {
  return {
    id: review.id,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    status: review.status as ReviewStatus,
    author: { name: review.user?.name ?? 'Viajante', avatarUrl: review.user?.profile?.avatarUrl ?? null },
    listing: reviewListing(review),
    partnerReply: review.partnerReply,
    partnerRepliedAt: toIso(review.partnerRepliedAt),
    createdAt: requiredIso(review.createdAt),
  };
}

function toReportView(report: ReviewReport): ReviewReportView {
  return {
    id: report.id,
    reason: report.reason,
    status: report.status as ReportStatus,
    reporter: { id: report.reporter.id, name: report.reporter.name },
    review: toReviewView(report.review),
    resolutionNote: report.resolutionNote,
    resolvedAt: toIso(report.resolvedAt),
    createdAt: requiredIso(report.createdAt),
  };
}

function reservationListing(reservation: Reservation) {
  if (reservation.accommodation) {
    return {
      kind: 'lodging' as const,
      id: reservation.accommodation.id,
      name: reservation.accommodation.name,
      slug: reservation.accommodation.slug,
    };
  }
  return {
    kind: 'experience' as const,
    id: reservation.experience?.id ?? (reservation.experienceId as string),
    name: reservation.experience?.name ?? '',
    slug: reservation.experience?.slug ?? '',
  };
}

function partnerUserOf(review: Review): string | null {
  return review.accommodation?.partner?.userId ?? review.experience?.partner?.userId ?? null;
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly reviewsRepository: ReviewsRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(userId: string, input: CreateReviewInput): Promise<ReviewView> {
    const reviewId = await this.reviewsRepository.transaction(async (manager) => {
      const reservation = await this.reviewsRepository.findReservationByCode(input.reservationCode, manager);
      if (!reservation || reservation.userId !== userId) throw notFound('Reserva não encontrada.');
      if (await this.reviewsRepository.reviewExistsForReservation(reservation.id, manager)) {
        throw new DomainException('REVIEW_ALREADY_EXISTS', 'Você já avaliou esta reserva.', HttpStatus.CONFLICT);
      }
      if (reservation.status !== 'completed') {
        throw new DomainException(
          'REVIEW_NOT_ALLOWED',
          'Só é possível avaliar depois que a reserva for concluída.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      const ownerUserId = reservation.accommodation?.partner?.userId ?? reservation.experience?.partner?.userId;
      if (ownerUserId === userId) {
        throw new DomainException('OWN_LISTING', 'Você não pode avaliar um anúncio do seu próprio negócio.', HttpStatus.UNPROCESSABLE_ENTITY);
      }
      const review = await this.reviewsRepository.saveReview(
        {
          reservationId: reservation.id,
          userId,
          accommodationId: reservation.accommodationId,
          experienceId: reservation.experienceId,
          rating: input.rating,
          title: input.title ?? '',
          comment: input.comment,
          status: 'published',
        },
        manager,
      );
      await this.reviewsRepository.recomputeRating(review, manager);
      const partnerUserId = reservation.accommodation?.partner?.userId ?? reservation.experience?.partner?.userId;
      if (partnerUserId) {
        const listingName = reservationListing(reservation).name;
        await this.notificationsService.notify(
          partnerUserId,
          {
            type: 'review_received',
            title: 'Nova avaliação recebida',
            body: `${listingName} recebeu uma avaliação de ${input.rating} ${input.rating === 1 ? 'estrela' : 'estrelas'}.`,
            link: '/parceiro/avaliacoes',
          },
          manager,
        );
      }
      return review.id;
    });
    return toReviewView((await this.reviewsRepository.findReview(reviewId)) as Review);
  }

  async listForAccommodation(id: string, query: ReviewListQuery): Promise<Paginated<ReviewView>> {
    return mapPage(
      await this.reviewsRepository.listPublished({ accommodationId: id }, query.sort, query.page, query.pageSize),
      toReviewView,
    );
  }

  async listForExperience(id: string, query: ReviewListQuery): Promise<Paginated<ReviewView>> {
    return mapPage(
      await this.reviewsRepository.listPublished({ experienceId: id }, query.sort, query.page, query.pageSize),
      toReviewView,
    );
  }

  async mine(userId: string, page: number, pageSize: number): Promise<Paginated<ReviewView>> {
    return mapPage(await this.reviewsRepository.listByUser(userId, page, pageSize), toReviewView);
  }

  async pending(userId: string): Promise<PendingReview[]> {
    const reservations = await this.reviewsRepository.listPendingReservations(userId);
    return reservations.map((reservation) => ({
      reservationCode: reservation.code,
      listing: reservationListing(reservation),
      completedAt: toIso(reservation.completedAt),
    }));
  }

  async forPartner(userId: string, page: number, pageSize: number): Promise<Paginated<ReviewView>> {
    const partner = await this.reviewsRepository.findPartnerByUser(userId);
    if (!partner || partner.status !== 'approved') {
      return { data: [], meta: { page, pageSize, total: 0, totalPages: 1 } };
    }
    return mapPage(await this.reviewsRepository.listForPartner(partner.id, page, pageSize), toReviewView);
  }

  async reply(userId: string, reviewId: string, input: ReplyReviewInput): Promise<ReviewView> {
    await this.reviewsRepository.transaction(async (manager) => {
      const review = await this.reviewsRepository.findReview(reviewId, manager);
      if (!review || partnerUserOf(review) !== userId) throw notFound('Avaliação não encontrada.');
      await this.reviewsRepository.saveReview(
        { id: review.id, partnerReply: input.reply, partnerRepliedAt: new Date() },
        manager,
      );
    });
    return toReviewView((await this.reviewsRepository.findReview(reviewId)) as Review);
  }

  async report(userId: string, reviewId: string, input: ReportReviewInput): Promise<MessageResponse> {
    await this.reviewsRepository.transaction(async (manager) => {
      const review = await this.reviewsRepository.findReview(reviewId, manager);
      if (!review || review.status !== 'published') throw notFound('Avaliação não encontrada.');
      if (review.userId === userId) {
        throw new DomainException('FORBIDDEN', 'Você não pode denunciar a sua própria avaliação.', HttpStatus.FORBIDDEN);
      }
      if (await this.reviewsRepository.reportExists(review.id, userId, manager)) {
        throw new DomainException('CONFLICT', 'Você já denunciou esta avaliação.', HttpStatus.CONFLICT);
      }
      await this.reviewsRepository.saveReport({ reviewId: review.id, reporterId: userId, reason: input.reason, status: 'open' }, manager);
      const adminIds = await this.reviewsRepository.findAdminIds(manager);
      for (const adminId of adminIds) {
        await this.notificationsService.notify(
          adminId,
          {
            type: 'review_reported',
            title: 'Avaliação denunciada',
            body: `Uma avaliação de ${reviewListing(review).name} foi denunciada. Motivo: ${input.reason}`,
            link: '/admin/avaliacoes',
          },
          manager,
        );
      }
    });
    return { message: 'Denúncia enviada. Nossa equipe vai analisar a avaliação.' };
  }

  async listReports(query: ReviewReportListQuery): Promise<Paginated<ReviewReportView>> {
    return mapPage(await this.reviewsRepository.listReports(query.status, query.page, query.pageSize), toReportView);
  }

  async resolveReport(adminId: string, reportId: string, input: ResolveReviewReportInput): Promise<ReviewReportView> {
    await this.reviewsRepository.transaction(async (manager) => {
      const report = await this.reviewsRepository.findReport(reportId, manager);
      if (!report) throw notFound('Denúncia não encontrada.');
      if (report.status !== 'open') {
        throw new DomainException('CONFLICT', 'Esta denúncia já foi analisada.', HttpStatus.CONFLICT);
      }
      const resolution = { resolvedBy: adminId, resolvedAt: new Date(), resolutionNote: input.note ?? null };
      if (input.action === 'hide') {
        await this.reviewsRepository.saveReview({ id: report.reviewId, status: 'hidden' }, manager);
        await this.reviewsRepository.recomputeRating(report.review, manager);
        await this.reviewsRepository.resolveOpenReports(report.reviewId, { status: 'resolved', ...resolution }, manager);
      } else {
        await this.reviewsRepository.saveReport({ id: report.id, status: 'dismissed', ...resolution }, manager);
      }
    });
    return toReportView((await this.reviewsRepository.findReport(reportId)) as ReviewReport);
  }
}
