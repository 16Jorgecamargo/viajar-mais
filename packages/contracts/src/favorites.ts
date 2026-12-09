import { z } from 'zod';
import { idSchema } from './common';
import { favoriteTargets } from './enums';

export const serviceCardSchema = z.object({
  target: z.enum(favoriteTargets),
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  coverImage: z.string().nullable(),
  coverAlt: z.string().nullable(),
  destination: z.object({
    id: idSchema,
    slug: z.string(),
    name: z.string(),
    regionCode: z.string(),
    regionName: z.string(),
  }),
  categoryName: z.string().nullable(),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  bookingCount: z.number().int(),
  fromPriceCents: z.number().int().nullable(),
  available: z.boolean(),
});
export type ServiceCard = z.infer<typeof serviceCardSchema>;

export const addFavoriteSchema = z.object({
  target: z.enum(favoriteTargets, { error: 'Escolha hospedagem ou experiência' }),
  id: idSchema,
});
export type AddFavoriteInput = z.infer<typeof addFavoriteSchema>;

export const favoriteParamsSchema = addFavoriteSchema;
export type FavoriteParams = z.infer<typeof favoriteParamsSchema>;

export const favoriteListQuerySchema = z.object({
  target: z.enum(favoriteTargets).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(24),
});
export type FavoriteListQuery = z.infer<typeof favoriteListQuerySchema>;

export const favoriteSchema = z.object({
  id: idSchema,
  target: z.enum(favoriteTargets),
  targetId: idSchema,
  createdAt: z.string(),
  card: serviceCardSchema,
});
export type Favorite = z.infer<typeof favoriteSchema>;

export const favoriteIdsSchema = z.object({
  accommodationIds: z.array(idSchema),
  experienceIds: z.array(idSchema),
});
export type FavoriteIds = z.infer<typeof favoriteIdsSchema>;
