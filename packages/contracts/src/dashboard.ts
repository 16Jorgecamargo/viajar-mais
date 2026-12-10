import { z } from 'zod';
import { idSchema, isoDateSchema } from './common';
import { partnerKinds, reservationKinds, reservationStatuses } from './enums';
import { phoneSchema } from './auth';

export const occupancyWindowSchema = z.object({
  from: z.string(),
  to: z.string(),
  reserved: z.number().int(),
  capacity: z.number().int(),
  rate: z.number(),
});
export type OccupancyWindow = z.infer<typeof occupancyWindowSchema>;

export const occupancySchema = z.object({
  next30Days: occupancyWindowSchema,
  last30Days: occupancyWindowSchema,
});
export type Occupancy = z.infer<typeof occupancySchema>;

export const monthlyRevenueSchema = z.object({
  month: z.string(),
  chargesCents: z.number().int(),
  refundsCents: z.number().int(),
  netCents: z.number().int(),
});
export type MonthlyRevenue = z.infer<typeof monthlyRevenueSchema>;

export const reservationStatusCountsSchema = z.object({
  total: z.number().int(),
  pending_payment: z.number().int(),
  confirmed: z.number().int(),
  completed: z.number().int(),
  cancelled: z.number().int(),
});
export type ReservationStatusCounts = z.infer<typeof reservationStatusCountsSchema>;

export const reportFormats = ['json', 'csv'] as const;
export type ReportFormat = (typeof reportFormats)[number];

export const MAX_REPORT_DAYS = 366;

export const reportQuerySchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
    format: z.enum(reportFormats).default('json'),
  })
  .refine((value) => value.to >= value.from, { message: 'O fim do período precisa ser depois do início', path: ['to'] });
export type ReportQuery = z.infer<typeof reportQuerySchema>;

export const reservationReportRowSchema = z.object({
  id: idSchema,
  code: z.string(),
  kind: z.enum(reservationKinds),
  status: z.enum(reservationStatuses),
  listingName: z.string(),
  partnerName: z.string(),
  guestName: z.string(),
  guestEmail: z.string().nullable(),
  serviceDate: z.string().nullable(),
  checkOut: z.string().nullable(),
  guests: z.number().int(),
  totalCents: z.number().int(),
  refundCents: z.number().int(),
  paid: z.boolean(),
  createdAt: z.string(),
});
export type ReservationReportRow = z.infer<typeof reservationReportRowSchema>;

export const reservationReportSchema = z.object({
  from: z.string(),
  to: z.string(),
  rows: z.array(reservationReportRowSchema),
  totals: z.object({
    count: reservationStatusCountsSchema,
    grossCents: z.number().int(),
    refundCents: z.number().int(),
  }),
});
export type ReservationReport = z.infer<typeof reservationReportSchema>;

export const financialReportRowSchema = z.object({
  id: idSchema,
  reference: z.string(),
  reservationCode: z.string(),
  listingName: z.string(),
  type: z.enum(['charge', 'refund']),
  method: z.string(),
  status: z.string(),
  amountCents: z.number().int(),
  processedAt: z.string(),
});
export type FinancialReportRow = z.infer<typeof financialReportRowSchema>;

export const financialReportSchema = z.object({
  from: z.string(),
  to: z.string(),
  rows: z.array(financialReportRowSchema),
  totals: z.object({
    chargesCents: z.number().int(),
    refundsCents: z.number().int(),
    declinedCount: z.number().int(),
    netCents: z.number().int(),
  }),
  byMonth: z.array(monthlyRevenueSchema),
});
export type FinancialReport = z.infer<typeof financialReportSchema>;

export const partnerUpcomingSchema = z.object({
  reservationId: idSchema,
  code: z.string(),
  kind: z.enum(reservationKinds),
  status: z.enum(reservationStatuses),
  listingName: z.string(),
  guestName: z.string(),
  startsAt: z.string(),
  guests: z.number().int(),
});

export const partnerRecentReviewSchema = z.object({
  id: idSchema,
  rating: z.number().int(),
  title: z.string(),
  comment: z.string(),
  authorFirstName: z.string(),
  listingName: z.string(),
  partnerReply: z.string().nullable(),
  createdAt: z.string(),
});

export const partnerDashboardSchema = z.object({
  partner: z.object({ id: idSchema, tradeName: z.string(), kind: z.enum(partnerKinds) }),
  listings: z.object({
    accommodations: z.number().int(),
    publishedAccommodations: z.number().int(),
    experiences: z.number().int(),
    publishedExperiences: z.number().int(),
  }),
  lodgingOccupancy: occupancySchema,
  sessionOccupancy: occupancySchema,
  reservations: reservationStatusCountsSchema,
  revenue: z.object({
    last6MonthsNetCents: z.number().int(),
    byMonth: z.array(monthlyRevenueSchema),
  }),
  upcoming: z.array(partnerUpcomingSchema),
  recentReviews: z.array(partnerRecentReviewSchema),
  rating: z.object({ average: z.number(), count: z.number().int() }),
});
export type PartnerDashboard = z.infer<typeof partnerDashboardSchema>;

export const partnerReportSchema = z.object({
  from: z.string(),
  to: z.string(),
  rows: z.array(reservationReportRowSchema),
  totals: z.object({
    count: reservationStatusCountsSchema,
    grossCents: z.number().int(),
    refundCents: z.number().int(),
    chargesCents: z.number().int(),
    refundsCents: z.number().int(),
    netCents: z.number().int(),
  }),
});
export type PartnerReport = z.infer<typeof partnerReportSchema>;

export const updatePartnerProfileSchema = z
  .object({
    tradeName: z.string().trim().min(2, 'Informe o nome comercial').max(120).optional(),
    phone: phoneSchema.optional(),
    description: z.string().trim().min(20, 'Conte um pouco mais sobre o seu negócio').max(2000).optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Informe ao menos um campo para atualizar',
  });
export type UpdatePartnerProfileInput = z.infer<typeof updatePartnerProfileSchema>;
