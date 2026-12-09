import { Injectable } from '@nestjs/common';
import { ArticleStatus, Season } from '@viajar/contracts';
import { DataSource, EntityManager } from 'typeorm';
import { toDbDateTime } from '../admin/reporting/dates';
import { Destination } from '../geo/entities/destination.entity';
import { Coupon } from '../loyalty/entities/coupon.entity';
import { Article } from './entities/article.entity';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';
import { Promotion } from './entities/promotion.entity';

export interface ArticleFilter {
  q?: string;
  status?: ArticleStatus;
  publishedOnly?: boolean;
}

export interface PromotionFilter {
  season?: Season;
  active?: boolean;
}

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (match) => `\\${match}`);
}

@Injectable()
export class ContentRepository {
  constructor(private readonly dataSource: DataSource) {}

  private manager(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  async listArticles(filter: ArticleFilter, page: number, pageSize: number): Promise<[Article[], number]> {
    const query = this.dataSource
      .getRepository(Article)
      .createQueryBuilder('article')
      .innerJoinAndSelect('article.author', 'author')
      .leftJoinAndSelect('article.destination', 'destination')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    if (filter.publishedOnly) {
      query
        .where('article.status = :published', { published: 'published' })
        .andWhere('article.publishedAt IS NOT NULL')
        .andWhere('article.publishedAt <= :now', { now: toDbDateTime(new Date()) })
        .orderBy('article.publishedAt', 'DESC');
    } else {
      query.orderBy('article.updatedAt', 'DESC');
      if (filter.status) query.where('article.status = :status', { status: filter.status });
    }
    if (filter.q) {
      query.andWhere("(article.title LIKE :q ESCAPE '\\' OR article.excerpt LIKE :q ESCAPE '\\')", {
        q: `%${escapeLike(filter.q)}%`,
      });
    }
    query.addOrderBy('article.id', 'ASC');
    return query.getManyAndCount();
  }

  findPublishedArticle(slug: string): Promise<Article | null> {
    return this.dataSource
      .getRepository(Article)
      .createQueryBuilder('article')
      .innerJoinAndSelect('article.author', 'author')
      .leftJoinAndSelect('article.destination', 'destination')
      .where('article.slug = :slug', { slug })
      .andWhere('article.status = :published', { published: 'published' })
      .andWhere('article.publishedAt IS NOT NULL')
      .andWhere('article.publishedAt <= :now', { now: toDbDateTime(new Date()) })
      .getOne();
  }

  findArticle(id: string, manager?: EntityManager): Promise<Article | null> {
    return this.manager(manager)
      .getRepository(Article)
      .findOne({ where: { id }, relations: { author: true, destination: true } });
  }

  articleSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
    const query = this.dataSource.getRepository(Article).createQueryBuilder('article').where('article.slug = :slug', { slug });
    if (exceptId) query.andWhere('article.id <> :exceptId', { exceptId });
    return query.getExists();
  }

  buildArticle(values: Partial<Article>): Article {
    return this.dataSource.getRepository(Article).create(values);
  }

  saveArticle(article: Article): Promise<Article> {
    return this.dataSource.getRepository(Article).save(article);
  }

  async deleteArticle(id: string): Promise<number> {
    const result = await this.dataSource.getRepository(Article).delete({ id });
    return result.affected ?? 0;
  }

  destinationExists(id: string): Promise<boolean> {
    return this.dataSource.getRepository(Destination).exists({ where: { id } });
  }

  couponExists(id: string): Promise<boolean> {
    return this.dataSource.getRepository(Coupon).exists({ where: { id } });
  }

  activePromotions(now: Date): Promise<Promotion[]> {
    const moment = toDbDateTime(now);
    return this.dataSource
      .getRepository(Promotion)
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.coupon', 'coupon')
      .where('promotion.active = :active', { active: 1 })
      .andWhere('promotion.startsAt <= :moment', { moment })
      .andWhere('promotion.endsAt > :moment', { moment })
      .orderBy('promotion.endsAt', 'ASC')
      .addOrderBy('promotion.title', 'ASC')
      .getMany();
  }

  upcomingOrActivePromotions(now: Date): Promise<Promotion[]> {
    return this.dataSource
      .getRepository(Promotion)
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.coupon', 'coupon')
      .where('promotion.active = :active', { active: 1 })
      .andWhere('promotion.endsAt > :moment', { moment: toDbDateTime(now) })
      .orderBy('promotion.startsAt', 'ASC')
      .addOrderBy('promotion.title', 'ASC')
      .getMany();
  }

  listPromotions(filter: PromotionFilter, page: number, pageSize: number): Promise<[Promotion[], number]> {
    const query = this.dataSource
      .getRepository(Promotion)
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.coupon', 'coupon')
      .orderBy('promotion.startsAt', 'DESC')
      .addOrderBy('promotion.id', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    if (filter.season) query.andWhere('promotion.season = :season', { season: filter.season });
    if (filter.active !== undefined) query.andWhere('promotion.active = :active', { active: filter.active ? 1 : 0 });
    return query.getManyAndCount();
  }

  findPromotion(id: string): Promise<Promotion | null> {
    return this.dataSource.getRepository(Promotion).findOne({ where: { id }, relations: { coupon: true } });
  }

  promotionTitleTaken(title: string, exceptId?: string): Promise<boolean> {
    const query = this.dataSource
      .getRepository(Promotion)
      .createQueryBuilder('promotion')
      .where('promotion.title = :title', { title });
    if (exceptId) query.andWhere('promotion.id <> :exceptId', { exceptId });
    return query.getExists();
  }

  buildPromotion(values: Partial<Promotion>): Promotion {
    return this.dataSource.getRepository(Promotion).create(values);
  }

  async savePromotion(promotion: Promotion): Promise<Promotion> {
    const saved = await this.dataSource.getRepository(Promotion).save(promotion);
    return (await this.findPromotion(saved.id)) as Promotion;
  }

  async deletePromotion(id: string): Promise<number> {
    const result = await this.dataSource.getRepository(Promotion).delete({ id });
    return result.affected ?? 0;
  }

  findSubscriptionByEmail(email: string): Promise<NewsletterSubscription | null> {
    return this.dataSource.getRepository(NewsletterSubscription).findOne({ where: { email } });
  }

  findSubscriptionByToken(tokenHash: string): Promise<NewsletterSubscription | null> {
    return this.dataSource.getRepository(NewsletterSubscription).findOne({ where: { confirmTokenHash: tokenHash } });
  }

  buildSubscription(values: Partial<NewsletterSubscription>): NewsletterSubscription {
    return this.dataSource.getRepository(NewsletterSubscription).create(values);
  }

  saveSubscription(subscription: NewsletterSubscription): Promise<NewsletterSubscription> {
    return this.dataSource.getRepository(NewsletterSubscription).save(subscription);
  }
}
