import { z } from 'zod';
import { categoryRefSchema, photoSchema, queryBooleanSchema, regionRefSchema } from './catalog';
import { idSchema, slugSchema } from './common';
import { destinationStatuses } from './enums';
import { experienceCardSchema } from './experiences';
import { accommodationCardSchema } from './lodging';

export const TOP_LISTINGS_PER_DESTINATION = 6;

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/, 'Use uma cor hexadecimal, ex.: #2F6B4F');

export const regionSchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string(),
  outlinePath: z.string(),
  color: z.string(),
  sortOrder: z.number().int(),
  destinationCount: z.number().int(),
  featuredDestinationCount: z.number().int(),
});
export type Region = z.infer<typeof regionSchema>;

export const regionListSchema = z.object({ data: z.array(regionSchema) });
export type RegionList = z.infer<typeof regionListSchema>;

export const updateRegionSchema = z
  .object({
    description: z.string().trim().min(10, 'Escreva uma descrição com pelo menos 10 caracteres').max(3000),
    color: hexColorSchema,
  })
  .partial()
  .refine((value) => value.description !== undefined || value.color !== undefined, {
    message: 'Informe a descrição ou a cor',
    path: ['description'],
  });
export type UpdateRegionInput = z.infer<typeof updateRegionSchema>;

export const destinationListQuerySchema = z.object({
  region: z.string().trim().max(40).optional(),
  q: z.string().trim().max(120).optional(),
  featured: queryBooleanSchema.optional(),
  category: slugSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type DestinationListQuery = z.infer<typeof destinationListQuerySchema>;

export const adminDestinationListQuerySchema = destinationListQuerySchema.extend({
  status: z.enum(destinationStatuses).optional(),
});
export type AdminDestinationListQuery = z.infer<typeof adminDestinationListQuerySchema>;

export const destinationCardSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  municipality: z.string(),
  state: z.string(),
  region: regionRefSchema,
  category: categoryRefSchema.nullable(),
  summary: z.string().nullable(),
  coverImage: z.string().nullable(),
  isFeatured: z.boolean(),
  mapX: z.number().nullable(),
  mapY: z.number().nullable(),
  status: z.enum(destinationStatuses),
  accommodationCount: z.number().int(),
  experienceCount: z.number().int(),
});
export type DestinationCard = z.infer<typeof destinationCardSchema>;

export const destinationPageSchema = z.object({
  data: z.array(destinationCardSchema),
  meta: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
});
export type DestinationPage = z.infer<typeof destinationPageSchema>;

export const pointOfInterestSchema = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string().nullable(),
  kind: z.string(),
});
export type PointOfInterest = z.infer<typeof pointOfInterestSchema>;

export const destinationDetailSchema = destinationCardSchema.extend({
  description: z.string().nullable(),
  travelTips: z.string().nullable(),
  bestSeason: z.string().nullable(),
  photos: z.array(photoSchema),
  pointsOfInterest: z.array(pointOfInterestSchema),
  topAccommodations: z.array(accommodationCardSchema),
  topExperiences: z.array(experienceCardSchema),
});
export type DestinationDetail = z.infer<typeof destinationDetailSchema>;

export const adminDestinationSchema = destinationCardSchema.extend({
  description: z.string().nullable(),
  travelTips: z.string().nullable(),
  bestSeason: z.string().nullable(),
  photos: z.array(photoSchema),
  pointsOfInterest: z.array(pointOfInterestSchema),
  updatedAt: z.string(),
});
export type AdminDestination = z.infer<typeof adminDestinationSchema>;

const destinationFields = {
  slug: slugSchema,
  name: z.string().trim().min(2, 'Informe o nome do destino').max(120),
  municipality: z.string().trim().min(2, 'Informe o município').max(120),
  regionCode: z.string().trim().min(2).max(40),
  categoryId: idSchema.nullable(),
  summary: z.string().trim().max(300).nullable(),
  description: z.string().trim().max(5000).nullable(),
  travelTips: z.string().trim().max(5000).nullable(),
  bestSeason: z.string().trim().max(120).nullable(),
  coverImage: z.string().trim().max(300).nullable(),
  mapX: z.number().min(0).max(10_000).nullable(),
  mapY: z.number().min(0).max(10_000).nullable(),
};

export const createDestinationSchema = z.object({
  ...destinationFields,
  slug: destinationFields.slug.optional(),
  categoryId: destinationFields.categoryId.optional(),
  summary: destinationFields.summary.optional(),
  description: destinationFields.description.optional(),
  travelTips: destinationFields.travelTips.optional(),
  bestSeason: destinationFields.bestSeason.optional(),
  coverImage: destinationFields.coverImage.optional(),
  mapX: destinationFields.mapX.optional(),
  mapY: destinationFields.mapY.optional(),
});
export type CreateDestinationInput = z.infer<typeof createDestinationSchema>;

export const updateDestinationSchema = z.object(destinationFields).partial();
export type UpdateDestinationInput = z.infer<typeof updateDestinationSchema>;

export const featureDestinationSchema = z.object({ featured: z.boolean() });
export type FeatureDestinationInput = z.infer<typeof featureDestinationSchema>;

export const pointOfInterestInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do ponto de interesse').max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  kind: z.string().trim().min(2, 'Informe o tipo').max(40),
});
export type PointOfInterestInput = z.infer<typeof pointOfInterestInputSchema>;

export const updatePointOfInterestSchema = pointOfInterestInputSchema.partial();
export type UpdatePointOfInterestInput = z.infer<typeof updatePointOfInterestSchema>;
