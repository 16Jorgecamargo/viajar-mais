import { z } from 'zod';
import { toQueryList } from './catalog';
import { isoDateSchema, slugSchema } from './common';
import { searchSorts } from './enums';
import { experiencePageSchema } from './experiences';
import { accommodationPageSchema, daysBetween, MAX_STAY_NIGHTS } from './lodging';

export const searchTypes = ['all', 'accommodation', 'experience'] as const;
export type SearchType = (typeof searchTypes)[number];

const optionalCents = z.coerce.number().int().min(0).max(100_000_000).optional();

export const searchQuerySchema = z
  .object({
    type: z.enum(searchTypes).default('all'),
    destination: slugSchema.optional(),
    region: z.string().trim().max(40).optional(),
    q: z.string().trim().max(120).optional(),
    category: slugSchema.optional(),
    minPrice: optionalCents,
    maxPrice: optionalCents,
    minRating: z.coerce.number().min(0).max(5).optional(),
    guests: z.coerce.number().int().min(1).max(30).optional(),
    amenities: z.preprocess(toQueryList, z.array(slugSchema).max(20).optional()),
    checkIn: isoDateSchema.optional(),
    checkOut: isoDateSchema.optional(),
    date: isoDateSchema.optional(),
    participants: z.coerce.number().int().min(1).max(50).optional(),
    sort: z.enum(searchSorts).default('relevance'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
  })
  .superRefine((value, context) => {
    if (Boolean(value.checkIn) !== Boolean(value.checkOut)) {
      context.addIssue({ code: 'custom', message: 'Informe a entrada e a saída', path: ['checkOut'] });
    }
    if (value.checkIn && value.checkOut) {
      const nights = daysBetween(value.checkIn, value.checkOut);
      if (nights < 1) {
        context.addIssue({ code: 'custom', message: 'A saída precisa ser depois da entrada', path: ['checkOut'] });
      } else if (nights > MAX_STAY_NIGHTS) {
        context.addIssue({ code: 'custom', message: `A estadia pode ter no máximo ${MAX_STAY_NIGHTS} noites`, path: ['checkOut'] });
      }
    }
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      context.addIssue({ code: 'custom', message: 'O preço mínimo precisa ser menor que o máximo', path: ['maxPrice'] });
    }
  });
export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchResultSchema = z.object({
  type: z.enum(searchTypes),
  accommodations: accommodationPageSchema.nullable(),
  experiences: experiencePageSchema.nullable(),
  totals: z.object({
    accommodations: z.number().int(),
    experiences: z.number().int(),
  }),
});
export type SearchResult = z.infer<typeof searchResultSchema>;
