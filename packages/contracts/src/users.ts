import { z } from 'zod';
import { idSchema, isoDateSchema } from './common';
import { phoneSchema } from './auth';
import { categoryScopes } from './enums';

export const userProfileSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
  city: z.string().nullable(),
  birthDate: z.string().nullable(),
  marketingOptIn: z.boolean(),
  acceptedTermsAt: z.string().nullable(),
  createdAt: z.string(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Informe seu nome').max(120).optional(),
    phone: phoneSchema.optional(),
    bio: z.string().trim().max(600, 'A apresentação pode ter no máximo 600 caracteres').nullable().optional(),
    city: z.string().trim().max(120).nullable().optional(),
    birthDate: isoDateSchema.nullable().optional(),
    marketingOptIn: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Informe ao menos um campo para atualizar' });
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const avatarResponseSchema = z.object({ avatarUrl: z.string() });
export type AvatarResponse = z.infer<typeof avatarResponseSchema>;

export const interestCategorySchema = z.object({
  id: idSchema,
  scope: z.enum(categoryScopes),
  slug: z.string(),
  name: z.string(),
});
export type InterestCategory = z.infer<typeof interestCategorySchema>;

export const interestsResponseSchema = z.object({ interests: z.array(interestCategorySchema) });
export type InterestsResponse = z.infer<typeof interestsResponseSchema>;

export const updateInterestsSchema = z.object({
  categoryIds: z.array(idSchema).max(30, 'Escolha no máximo 30 interesses'),
});
export type UpdateInterestsInput = z.infer<typeof updateInterestsSchema>;
