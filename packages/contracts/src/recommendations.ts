import { z } from 'zod';
import { idSchema } from './common';

export const recommendationTypes = ['accommodation', 'experience', 'destination'] as const;
export type RecommendationType = (typeof recommendationTypes)[number];

export const recommendationQuerySchema = z.object({
  type: z.enum(recommendationTypes).default('accommodation'),
  limit: z.coerce.number().int().min(1).max(24).default(8),
});
export type RecommendationQuery = z.infer<typeof recommendationQuerySchema>;

export const recommendationSchema = z.object({
  type: z.enum(recommendationTypes),
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string().nullable(),
  coverImage: z.string().nullable(),
  coverAlt: z.string().nullable(),
  region: z.object({ code: z.string(), name: z.string() }),
  destinationName: z.string().nullable(),
  destinationSlug: z.string().nullable(),
  categoryName: z.string().nullable(),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  fromPriceCents: z.number().int().nullable(),
  score: z.number().int(),
  reason: z.string(),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const recommendationListSchema = z.object({
  type: z.enum(recommendationTypes),
  personalized: z.boolean(),
  data: z.array(recommendationSchema),
});
export type RecommendationList = z.infer<typeof recommendationListSchema>;
