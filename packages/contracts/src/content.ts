import { z } from 'zod';
import { emailSchema } from './auth';
import { idSchema, isoDateTimeSchema, slugSchema } from './common';
import { articleStatuses, categoryScopes, discountTypes, seasons } from './enums';
import { serviceCardSchema } from './favorites';

export const articleSummarySchema = z.object({
  id: idSchema,
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  coverImage: z.string().nullable(),
  coverAlt: z.string().nullable(),
  publishedAt: z.string().nullable(),
  authorName: z.string(),
  destination: z.object({ id: idSchema, slug: z.string(), name: z.string() }).nullable(),
});
export type ArticleSummary = z.infer<typeof articleSummarySchema>;

export const articleSchema = articleSummarySchema.extend({ body: z.string() });
export type Article = z.infer<typeof articleSchema>;

export const adminArticleSchema = articleSchema.extend({
  status: z.enum(articleStatuses),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AdminArticle = z.infer<typeof adminArticleSchema>;

export const articleListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(9),
});
export type ArticleListQuery = z.infer<typeof articleListQuerySchema>;

export const adminArticleListQuerySchema = articleListQuerySchema.extend({
  status: z.enum(articleStatuses).optional(),
});
export type AdminArticleListQuery = z.infer<typeof adminArticleListQuerySchema>;

const coverImageSchema = z
  .string()
  .trim()
  .max(300)
  .regex(/^(\/|https?:\/\/)/, 'Use um caminho começando com / ou um endereço http(s)');

export const createArticleSchema = z.object({
  title: z.string().trim().min(3, 'Informe o título').max(160),
  slug: slugSchema.optional(),
  excerpt: z.string().trim().min(10, 'Escreva um resumo curto').max(300),
  body: z.string().trim().min(20, 'O texto está muito curto').max(50_000),
  coverImage: coverImageSchema.nullable().optional(),
  coverAlt: z.string().trim().max(300).nullable().optional(),
  destinationId: idSchema.nullable().optional(),
  status: z.enum(articleStatuses).default('draft'),
});
export type CreateArticleInput = z.infer<typeof createArticleSchema>;

export const updateArticleSchema = z.object({
  title: z.string().trim().min(3, 'Informe o título').max(160).optional(),
  slug: slugSchema.optional(),
  excerpt: z.string().trim().min(10, 'Escreva um resumo curto').max(300).optional(),
  body: z.string().trim().min(20, 'O texto está muito curto').max(50_000).optional(),
  coverImage: coverImageSchema.nullable().optional(),
  coverAlt: z.string().trim().max(300).nullable().optional(),
  destinationId: idSchema.nullable().optional(),
  status: z.enum(articleStatuses).optional(),
});
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;

export const newsletterSubscribeSchema = z.object({ email: emailSchema });
export type NewsletterSubscribeInput = z.infer<typeof newsletterSubscribeSchema>;

export const newsletterTokenQuerySchema = z.object({
  token: z.string().trim().regex(/^[a-f0-9]{64}$/, 'Link inválido'),
});
export type NewsletterTokenQuery = z.infer<typeof newsletterTokenQuerySchema>;

export const newsletterStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'unsubscribed']),
  message: z.string(),
});
export type NewsletterStatus = z.infer<typeof newsletterStatusSchema>;

export const promotionCouponSchema = z.object({
  id: idSchema,
  code: z.string(),
  discountType: z.enum(discountTypes),
  discountValue: z.number().int(),
});

export const promotionSchema = z.object({
  id: idSchema,
  title: z.string(),
  subtitle: z.string(),
  season: z.enum(seasons),
  startsAt: z.string(),
  endsAt: z.string(),
  active: z.boolean(),
  coupon: promotionCouponSchema.nullable(),
});
export type Promotion = z.infer<typeof promotionSchema>;

export const promotionListSchema = z.object({ data: z.array(promotionSchema) });
export type PromotionList = z.infer<typeof promotionListSchema>;

export const adminPromotionListQuerySchema = z.object({
  season: z.enum(seasons).optional(),
  active: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type AdminPromotionListQuery = z.infer<typeof adminPromotionListQuerySchema>;

export const createPromotionSchema = z
  .object({
    title: z.string().trim().min(3, 'Informe o título').max(120),
    subtitle: z.string().trim().min(3, 'Informe o texto da promoção').max(300),
    season: z.enum(seasons, { error: 'Escolha a temporada' }),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema,
    couponId: idSchema.nullable().optional(),
    active: z.boolean().default(true),
  })
  .refine((value) => value.endsAt > value.startsAt, { message: 'O fim precisa ser depois do início', path: ['endsAt'] });
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;

export const updatePromotionSchema = z
  .object({
    title: z.string().trim().min(3, 'Informe o título').max(120).optional(),
    subtitle: z.string().trim().min(3, 'Informe o texto da promoção').max(300).optional(),
    season: z.enum(seasons).optional(),
    startsAt: isoDateTimeSchema.optional(),
    endsAt: isoDateTimeSchema.optional(),
    couponId: idSchema.nullable().optional(),
    active: z.boolean().optional(),
  })
  .refine((value) => !value.startsAt || !value.endsAt || value.endsAt > value.startsAt, {
    message: 'O fim precisa ser depois do início',
    path: ['endsAt'],
  });
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;

export const landingRegionSchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string(),
  color: z.string(),
  sortOrder: z.number().int(),
  destinationCount: z.number().int(),
  accommodationCount: z.number().int(),
  experienceCount: z.number().int(),
});

export const landingDestinationCategorySchema = z.object({
  id: idSchema,
  scope: z.enum(categoryScopes),
  slug: z.string(),
  name: z.string(),
});
export type LandingDestinationCategory = z.infer<typeof landingDestinationCategorySchema>;

export const landingDestinationSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string().nullable(),
  coverImage: z.string().nullable(),
  bestSeason: z.string().nullable(),
  mapX: z.number().nullable(),
  mapY: z.number().nullable(),
  region: z.object({ code: z.string(), name: z.string(), color: z.string() }),
  accommodationCount: z.number().int(),
  experienceCount: z.number().int(),
  categories: z.array(landingDestinationCategorySchema).optional(),
  tags: z.array(z.string()).optional(),
});

export const landingSeasonSchema = z.object({
  season: z.enum(seasons),
  label: z.string(),
  promotions: z.array(promotionSchema),
});

export const landingTestimonialSchema = z.object({
  id: idSchema,
  rating: z.number().int(),
  title: z.string(),
  comment: z.string(),
  authorFirstName: z.string(),
  authorCity: z.string().nullable(),
  listingName: z.string(),
  listingSlug: z.string(),
  target: z.enum(['accommodation', 'experience']),
  createdAt: z.string(),
  coverImage: z.string().nullable().optional(),
});

export const landingStatsSchema = z.object({
  publishedAccommodations: z.number().int(),
  publishedExperiences: z.number().int(),
  publishedDestinations: z.number().int(),
  approvedPartners: z.number().int(),
});

export const landingResponseSchema = z.object({
  generatedAt: z.string(),
  activePromotion: promotionSchema.nullable(),
  regions: z.array(landingRegionSchema),
  featuredDestinations: z.array(landingDestinationSchema),
  recommendedStays: z.array(serviceCardSchema),
  experiences: z.array(serviceCardSchema),
  seasons: z.array(landingSeasonSchema),
  testimonials: z.array(landingTestimonialSchema),
  articles: z.array(articleSummarySchema),
  stats: landingStatsSchema,
});
export type LandingResponse = z.infer<typeof landingResponseSchema>;
