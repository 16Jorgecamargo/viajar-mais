import {
  AdminArticle,
  Article as ArticleView,
  ArticleStatus,
  ArticleSummary,
  DiscountType,
  Promotion as PromotionView,
  Season,
} from '@viajar/contracts';
import { Article } from './entities/article.entity';
import { Promotion } from './entities/promotion.entity';

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toArticleSummary(article: Article): ArticleSummary {
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    coverImage: article.coverImage,
    coverAlt: article.coverAlt,
    publishedAt: iso(article.publishedAt),
    authorName: article.author?.name ?? 'Equipe Viajar+',
    destination: article.destination
      ? { id: article.destination.id, slug: article.destination.slug, name: article.destination.name }
      : null,
  };
}

export function toArticleView(article: Article): ArticleView {
  return { ...toArticleSummary(article), body: article.body };
}

export function toAdminArticle(article: Article): AdminArticle {
  return {
    ...toArticleView(article),
    status: article.status as ArticleStatus,
    createdAt: iso(article.createdAt) ?? new Date().toISOString(),
    updatedAt: iso(article.updatedAt) ?? new Date().toISOString(),
  };
}

export function toPromotionView(promotion: Promotion): PromotionView {
  return {
    id: promotion.id,
    title: promotion.title,
    subtitle: promotion.subtitle,
    season: promotion.season as Season,
    startsAt: iso(promotion.startsAt) ?? '',
    endsAt: iso(promotion.endsAt) ?? '',
    active: Boolean(promotion.active),
    coupon: promotion.coupon
      ? {
          id: promotion.coupon.id,
          code: promotion.coupon.code,
          discountType: promotion.coupon.discountType as DiscountType,
          discountValue: promotion.coupon.discountValue,
        }
      : null,
  };
}
