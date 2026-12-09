import { z } from 'zod';
import { idSchema, isoDateSchema } from './common';
import { partnerKinds, partnerStatuses, roleCodes, userStatuses } from './enums';
import { monthlyRevenueSchema, occupancySchema, reservationStatusCountsSchema } from './dashboard';

export const adminDashboardSchema = z.object({
  generatedAt: z.string(),
  users: z.object({ total: z.number().int(), active: z.number().int(), suspended: z.number().int() }),
  partners: z.object({ approved: z.number().int(), pending: z.number().int(), total: z.number().int() }),
  listings: z.object({
    publishedAccommodations: z.number().int(),
    totalAccommodations: z.number().int(),
    publishedExperiences: z.number().int(),
    totalExperiences: z.number().int(),
  }),
  reservations: reservationStatusCountsSchema,
  occupancy: occupancySchema,
  topExperiences: z.array(
    z.object({
      id: idSchema,
      slug: z.string(),
      name: z.string(),
      bookings: z.number().int(),
      revenueCents: z.number().int(),
    }),
  ),
  revenue: z.object({
    totalNetCents: z.number().int(),
    totalChargesCents: z.number().int(),
    totalRefundsCents: z.number().int(),
    byMonth: z.array(monthlyRevenueSchema),
  }),
  accommodationRating: z.object({ average: z.number(), count: z.number().int() }),
  reservationsPerDay: z.array(z.object({ date: z.string(), count: z.number().int() })),
});
export type AdminDashboard = z.infer<typeof adminDashboardSchema>;

export const adminUserListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  role: z.enum(roleCodes).optional(),
  status: z.enum(userStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>;

export const adminUserSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  status: z.enum(userStatuses),
  roles: z.array(z.enum(roleCodes)),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string(),
  partner: z
    .object({ id: idSchema, kind: z.enum(partnerKinds), status: z.enum(partnerStatuses), tradeName: z.string() })
    .nullable(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

export const updateUserStatusSchema = z.object({
  status: z.enum(userStatuses, { error: 'Escolha ativo ou suspenso' }),
  reason: z.string().trim().max(500).optional(),
});
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;

export const updateUserRolesSchema = z.object({
  roles: z
    .array(z.enum(roleCodes))
    .min(1, 'Escolha ao menos um papel')
    .max(roleCodes.length)
    .refine((roles) => new Set(roles).size === roles.length, { message: 'Papel repetido' }),
});
export type UpdateUserRolesInput = z.infer<typeof updateUserRolesSchema>;

export const auditLogQuerySchema = z
  .object({
    actorId: idSchema.optional(),
    action: z.string().trim().max(80).optional(),
    entity: z.string().trim().max(60).optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
  })
  .refine((value) => !value.from || !value.to || value.to >= value.from, {
    message: 'O fim do período precisa ser depois do início',
    path: ['to'],
  });
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

export const auditLogSchema = z.object({
  id: idSchema,
  actor: z.object({ id: idSchema, name: z.string(), email: z.string() }).nullable(),
  action: z.string(),
  entity: z.string(),
  entityId: z.string().nullable(),
  payload: z.record(z.string(), z.unknown()).nullable(),
  ip: z.string().nullable(),
  createdAt: z.string(),
});
export type AuditLogEntry = z.infer<typeof auditLogSchema>;
