import { z } from 'zod';
import { idSchema, slugSchema } from './common';
import { categoryScopes, listingStatuses } from './enums';

export function toQueryList(value: unknown): unknown {
  if (value === undefined || value === null || value === '') return undefined;
  const items = Array.isArray(value) ? value : [value];
  return items
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export const queryBooleanSchema = z.preprocess((value) => {
  if (value === 'true' || value === '1' || value === true) return true;
  if (value === 'false' || value === '0' || value === false) return false;
  return value;
}, z.boolean());

export const iconSchema = z
  .string()
  .trim()
  .max(40)
  .regex(/^[a-z0-9-]+$/, 'Use apenas letras minúsculas, números e hífens');

export const categorySchema = z.object({
  id: idSchema,
  scope: z.enum(categoryScopes),
  slug: z.string(),
  name: z.string(),
  icon: z.string().nullable(),
});
export type Category = z.infer<typeof categorySchema>;

export const categoryRefSchema = categorySchema.pick({ id: true, slug: true, name: true, icon: true });
export type CategoryRef = z.infer<typeof categoryRefSchema>;

export const categoryListQuerySchema = z.object({
  scope: z.enum(categoryScopes).optional(),
});
export type CategoryListQuery = z.infer<typeof categoryListQuerySchema>;

export const categoryListSchema = z.object({ data: z.array(categorySchema) });
export type CategoryList = z.infer<typeof categoryListSchema>;

export const createCategorySchema = z.object({
  scope: z.enum(categoryScopes, { error: 'Escolha onde a categoria será usada' }),
  slug: slugSchema,
  name: z.string().trim().min(2, 'Informe o nome da categoria').max(80),
  icon: iconSchema.nullable().optional(),
});
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = createCategorySchema.omit({ scope: true }).partial();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const amenitySchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  icon: z.string().nullable(),
});
export type Amenity = z.infer<typeof amenitySchema>;

export const amenityListSchema = z.object({ data: z.array(amenitySchema) });
export type AmenityList = z.infer<typeof amenityListSchema>;

export const createAmenitySchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2, 'Informe o nome da comodidade').max(80),
  icon: iconSchema.nullable().optional(),
});
export type CreateAmenityInput = z.infer<typeof createAmenitySchema>;

export const updateAmenitySchema = createAmenitySchema.partial();
export type UpdateAmenityInput = z.infer<typeof updateAmenitySchema>;

export const photoSchema = z.object({
  id: idSchema,
  url: z.string(),
  alt: z.string(),
  sortOrder: z.number().int(),
});
export type Photo = z.infer<typeof photoSchema>;

export const photoListSchema = z.object({ data: z.array(photoSchema) });
export type PhotoList = z.infer<typeof photoListSchema>;

export const reorderPhotosSchema = z.object({
  photoIds: z.array(idSchema).min(1, 'Informe a ordem das fotos').max(30),
});
export type ReorderPhotosInput = z.infer<typeof reorderPhotosSchema>;

export const photoUploadFieldsSchema = z.object({
  alt: z.string().trim().max(300).optional(),
});
export type PhotoUploadFields = z.infer<typeof photoUploadFieldsSchema>;

export const listingTypes = ['accommodation', 'experience'] as const;
export type ListingType = (typeof listingTypes)[number];

export const rejectListingSchema = z.object({
  reason: z.string().trim().min(5, 'Explique o motivo').max(500),
});
export type RejectListingInput = z.infer<typeof rejectListingSchema>;

export const suspendListingSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .max(500)
      .refine((value) => value.length === 0 || value.length >= 5, { message: 'Explique o motivo' })
      .optional(),
  })
  .default({});
export type SuspendListingInput = z.infer<typeof suspendListingSchema>;

export const adminListingQuerySchema = z.object({
  type: z.enum([...listingTypes, 'all']).default('all'),
  status: z.enum(listingStatuses).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type AdminListingQuery = z.infer<typeof adminListingQuerySchema>;

export const adminListingSchema = z.object({
  id: idSchema,
  type: z.enum(listingTypes),
  slug: z.string(),
  name: z.string(),
  status: z.enum(listingStatuses),
  rejectionReason: z.string().nullable(),
  partner: z.object({ id: idSchema, tradeName: z.string() }),
  destination: z.object({ id: idSchema, name: z.string(), slug: z.string() }),
  updatedAt: z.string(),
});
export type AdminListing = z.infer<typeof adminListingSchema>;

export const destinationRefSchema = z.object({ id: idSchema, slug: z.string(), name: z.string() });
export type DestinationRef = z.infer<typeof destinationRefSchema>;

export const regionRefSchema = z.object({ code: z.string(), name: z.string() });
export type RegionRef = z.infer<typeof regionRefSchema>;

export const ratingSummarySchema = z.object({
  average: z.number(),
  count: z.number().int(),
});
export type RatingSummary = z.infer<typeof ratingSummarySchema>;

export const listingStatusFilterSchema = z.object({
  status: z.enum(listingStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type ListingStatusFilter = z.infer<typeof listingStatusFilterSchema>;
