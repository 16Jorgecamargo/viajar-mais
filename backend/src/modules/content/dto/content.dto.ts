import {
  adminArticleListQuerySchema,
  adminArticleSchema,
  adminPromotionListQuerySchema,
  articleListQuerySchema,
  articleSchema,
  articleSummarySchema,
  createArticleSchema,
  createPromotionSchema,
  landingResponseSchema,
  messageResponseSchema,
  newsletterStatusSchema,
  newsletterSubscribeSchema,
  newsletterTokenQuerySchema,
  paginatedSchema,
  promotionListSchema,
  promotionSchema,
  updateArticleSchema,
  updatePromotionSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class ArticleListQueryDto extends createZodDto(articleListQuerySchema) {}
export class AdminArticleListQueryDto extends createZodDto(adminArticleListQuerySchema) {}
export class ArticleDto extends createZodDto(articleSchema) {}
export class ArticleSummaryPageDto extends createZodDto(paginatedSchema(articleSummarySchema)) {}
export class AdminArticleDto extends createZodDto(adminArticleSchema) {}
export class AdminArticlePageDto extends createZodDto(paginatedSchema(adminArticleSchema)) {}
export class CreateArticleDto extends createZodDto(createArticleSchema) {}
export class UpdateArticleDto extends createZodDto(updateArticleSchema) {}
export class NewsletterSubscribeDto extends createZodDto(newsletterSubscribeSchema) {}
export class NewsletterTokenQueryDto extends createZodDto(newsletterTokenQuerySchema) {}
export class NewsletterStatusDto extends createZodDto(newsletterStatusSchema) {}
export class ContentMessageDto extends createZodDto(messageResponseSchema) {}
export class PromotionDto extends createZodDto(promotionSchema) {}
export class PromotionListDto extends createZodDto(promotionListSchema) {}
export class PromotionPageDto extends createZodDto(paginatedSchema(promotionSchema)) {}
export class AdminPromotionListQueryDto extends createZodDto(adminPromotionListQuerySchema) {}
export class CreatePromotionDto extends createZodDto(createPromotionSchema) {}
export class UpdatePromotionDto extends createZodDto(updatePromotionSchema) {}
export class LandingResponseDto extends createZodDto(landingResponseSchema) {}
