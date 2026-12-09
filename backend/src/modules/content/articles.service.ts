import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminArticle,
  AdminArticleListQuery,
  Article as ArticleView,
  ArticleListQuery,
  ArticleSummary,
  CreateArticleInput,
  Paginated,
  UpdateArticleInput,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { ContentRepository } from './content.repository';
import { toAdminArticle, toArticleSummary, toArticleView } from './content.mappers';
import { Article } from './entities/article.entity';
import { LandingCache } from './landing.cache';
import { slugify } from './slugify';

const ARTICLE_NOT_FOUND = 'Artigo não encontrado.';

@Injectable()
export class ArticlesService {
  constructor(
    private readonly contentRepository: ContentRepository,
    private readonly landingCache: LandingCache,
  ) {}

  async listPublished(query: ArticleListQuery): Promise<Paginated<ArticleSummary>> {
    const [articles, total] = await this.contentRepository.listArticles(
      { q: query.q, publishedOnly: true },
      query.page,
      query.pageSize,
    );
    return { data: articles.map(toArticleSummary), meta: buildPaginationMeta(query.page, query.pageSize, total) };
  }

  async latest(limit: number): Promise<ArticleSummary[]> {
    const [articles] = await this.contentRepository.listArticles({ publishedOnly: true }, 1, limit);
    return articles.map(toArticleSummary);
  }

  async findPublished(slug: string): Promise<ArticleView> {
    const article = await this.contentRepository.findPublishedArticle(slug);
    if (!article) throw notFound(ARTICLE_NOT_FOUND);
    return toArticleView(article);
  }

  async listAdmin(query: AdminArticleListQuery): Promise<Paginated<AdminArticle>> {
    const [articles, total] = await this.contentRepository.listArticles(
      { q: query.q, status: query.status },
      query.page,
      query.pageSize,
    );
    return { data: articles.map(toAdminArticle), meta: buildPaginationMeta(query.page, query.pageSize, total) };
  }

  async findAdmin(id: string): Promise<AdminArticle> {
    return toAdminArticle(await this.findOrFail(id));
  }

  async create(authorId: string, input: CreateArticleInput): Promise<AdminArticle> {
    const slug = input.slug ?? slugify(input.title, 120);
    if (!slug) {
      throw new DomainException('VALIDATION_FAILED', 'Informe um endereço (slug) para o artigo.', HttpStatus.BAD_REQUEST, [
        { field: 'slug', message: 'Informe um endereço válido' },
      ]);
    }
    await this.assertSlugFree(slug);
    if (input.destinationId) await this.assertDestination(input.destinationId);
    const article = this.contentRepository.buildArticle({
      slug,
      title: input.title,
      excerpt: input.excerpt,
      body: input.body,
      coverImage: input.coverImage ?? null,
      coverAlt: input.coverAlt ?? null,
      destinationId: input.destinationId ?? null,
      authorId,
      status: input.status,
      publishedAt: input.status === 'published' ? new Date() : null,
    });
    const saved = await this.contentRepository.saveArticle(article);
    this.landingCache.clear();
    return this.findAdmin(saved.id);
  }

  async update(id: string, input: UpdateArticleInput): Promise<AdminArticle> {
    const article = await this.findOrFail(id);
    if (input.slug !== undefined && input.slug !== article.slug) {
      await this.assertSlugFree(input.slug, article.id);
      article.slug = input.slug;
    }
    if (input.destinationId) await this.assertDestination(input.destinationId);
    if (input.title !== undefined) article.title = input.title;
    if (input.excerpt !== undefined) article.excerpt = input.excerpt;
    if (input.body !== undefined) article.body = input.body;
    if (input.coverImage !== undefined) article.coverImage = input.coverImage;
    if (input.coverAlt !== undefined) article.coverAlt = input.coverAlt;
    if (input.destinationId !== undefined) article.destinationId = input.destinationId;
    if (input.status !== undefined && input.status !== article.status) {
      article.status = input.status;
      article.publishedAt = input.status === 'published' ? new Date() : null;
    }
    const { author: _author, destination: _destination, ...columns } = article;
    await this.contentRepository.saveArticle(this.contentRepository.buildArticle(columns));
    this.landingCache.clear();
    return this.findAdmin(article.id);
  }

  async remove(id: string): Promise<void> {
    const removed = await this.contentRepository.deleteArticle(id);
    if (removed === 0) throw notFound(ARTICLE_NOT_FOUND);
    this.landingCache.clear();
  }

  private async findOrFail(id: string): Promise<Article> {
    const article = await this.contentRepository.findArticle(id);
    if (!article) throw notFound(ARTICLE_NOT_FOUND);
    return article;
  }

  private async assertSlugFree(slug: string, exceptId?: string): Promise<void> {
    if (await this.contentRepository.articleSlugTaken(slug, exceptId)) {
      throw new DomainException('CONFLICT', 'Já existe um artigo com este endereço.', HttpStatus.CONFLICT, [
        { field: 'slug', message: 'Escolha outro endereço' },
      ]);
    }
  }

  private async assertDestination(id: string): Promise<void> {
    if (!(await this.contentRepository.destinationExists(id))) throw notFound('Destino não encontrado.');
  }
}
