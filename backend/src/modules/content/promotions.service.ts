import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminPromotionListQuery,
  CreatePromotionInput,
  Paginated,
  Promotion as PromotionView,
  UpdatePromotionInput,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { ContentRepository } from './content.repository';
import { toPromotionView } from './content.mappers';
import { Promotion } from './entities/promotion.entity';
import { LandingCache } from './landing.cache';

const PROMOTION_NOT_FOUND = 'Promoção não encontrada.';

@Injectable()
export class PromotionsService {
  constructor(
    private readonly contentRepository: ContentRepository,
    private readonly landingCache: LandingCache,
  ) {}

  async active(now: Date = new Date()): Promise<PromotionView[]> {
    return (await this.contentRepository.activePromotions(now)).map(toPromotionView);
  }

  async upcomingOrActive(now: Date = new Date()): Promise<PromotionView[]> {
    return (await this.contentRepository.upcomingOrActivePromotions(now)).map(toPromotionView);
  }

  async list(query: AdminPromotionListQuery): Promise<Paginated<PromotionView>> {
    const [promotions, total] = await this.contentRepository.listPromotions(
      { season: query.season, active: query.active },
      query.page,
      query.pageSize,
    );
    return { data: promotions.map(toPromotionView), meta: buildPaginationMeta(query.page, query.pageSize, total) };
  }

  async create(input: CreatePromotionInput): Promise<PromotionView> {
    await this.assertTitleFree(input.title);
    if (input.couponId) await this.assertCoupon(input.couponId);
    const promotion = this.contentRepository.buildPromotion({
      title: input.title,
      subtitle: input.subtitle,
      season: input.season,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      couponId: input.couponId ?? null,
      active: input.active,
    });
    const saved = await this.contentRepository.savePromotion(promotion);
    this.landingCache.clear();
    return toPromotionView(saved);
  }

  async update(id: string, input: UpdatePromotionInput): Promise<PromotionView> {
    const current = await this.findOrFail(id);
    if (input.title !== undefined && input.title !== current.title) await this.assertTitleFree(input.title, id);
    if (input.couponId) await this.assertCoupon(input.couponId);
    const startsAt = input.startsAt ? new Date(input.startsAt) : current.startsAt;
    const endsAt = input.endsAt ? new Date(input.endsAt) : current.endsAt;
    if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      throw new DomainException('INVALID_DATE_RANGE', 'O fim precisa ser depois do início.', HttpStatus.BAD_REQUEST, [
        { field: 'endsAt', message: 'O fim precisa ser depois do início' },
      ]);
    }
    const { coupon: _coupon, ...columns } = current;
    const promotion = this.contentRepository.buildPromotion({
      ...columns,
      title: input.title ?? current.title,
      subtitle: input.subtitle ?? current.subtitle,
      season: input.season ?? current.season,
      startsAt,
      endsAt,
      couponId: input.couponId !== undefined ? input.couponId : current.couponId,
      active: input.active ?? current.active,
    });
    const saved = await this.contentRepository.savePromotion(promotion);
    this.landingCache.clear();
    return toPromotionView(saved);
  }

  async remove(id: string): Promise<void> {
    const removed = await this.contentRepository.deletePromotion(id);
    if (removed === 0) throw notFound(PROMOTION_NOT_FOUND);
    this.landingCache.clear();
  }

  private async findOrFail(id: string): Promise<Promotion> {
    const promotion = await this.contentRepository.findPromotion(id);
    if (!promotion) throw notFound(PROMOTION_NOT_FOUND);
    return promotion;
  }

  private async assertTitleFree(title: string, exceptId?: string): Promise<void> {
    if (await this.contentRepository.promotionTitleTaken(title, exceptId)) {
      throw new DomainException('CONFLICT', 'Já existe uma promoção com este título.', HttpStatus.CONFLICT, [
        { field: 'title', message: 'Escolha outro título' },
      ]);
    }
  }

  private async assertCoupon(id: string): Promise<void> {
    if (!(await this.contentRepository.couponExists(id))) throw notFound('Cupom não encontrado.');
  }
}
