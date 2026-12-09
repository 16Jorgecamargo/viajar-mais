import { z } from 'zod';
import { idSchema, ratingSchema } from './common';
import { reportStatuses, reservationKinds, reviewStatuses } from './enums';

export const reviewSorts = ['recent', 'rating_desc', 'rating_asc'] as const;
export type ReviewSort = (typeof reviewSorts)[number];

export const createReviewSchema = z.object({
  reservationCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^VJ-[A-Z0-9]{6}$/, 'Código de reserva inválido'),
  rating: ratingSchema,
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(10, 'Conte um pouco mais sobre a sua experiência').max(2000),
});
export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export const reviewListingSchema = z.object({
  kind: z.enum(reservationKinds),
  id: idSchema,
  name: z.string(),
  slug: z.string(),
});

export const reviewSchema = z.object({
  id: idSchema,
  rating: z.number().int().min(1).max(5),
  title: z.string(),
  comment: z.string(),
  status: z.enum(reviewStatuses),
  author: z.object({ name: z.string(), avatarUrl: z.string().nullable() }),
  listing: reviewListingSchema,
  partnerReply: z.string().nullable(),
  partnerRepliedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type ReviewView = z.infer<typeof reviewSchema>;

export const reviewListQuerySchema = z.object({
  sort: z.enum(reviewSorts).default('recent'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
export type ReviewListQuery = z.infer<typeof reviewListQuerySchema>;

export const pendingReviewSchema = z.object({
  reservationCode: z.string(),
  listing: reviewListingSchema,
  completedAt: z.string().nullable(),
});
export type PendingReview = z.infer<typeof pendingReviewSchema>;

export const replyReviewSchema = z.object({
  reply: z.string().trim().min(2, 'Escreva a resposta').max(1000),
});
export type ReplyReviewInput = z.infer<typeof replyReviewSchema>;

export const reportReviewSchema = z.object({
  reason: z.string().trim().min(5, 'Conte o motivo da denúncia').max(500),
});
export type ReportReviewInput = z.infer<typeof reportReviewSchema>;

export const reviewReportSchema = z.object({
  id: idSchema,
  reason: z.string(),
  status: z.enum(reportStatuses),
  reporter: z.object({ id: idSchema, name: z.string() }),
  review: reviewSchema,
  resolutionNote: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type ReviewReportView = z.infer<typeof reviewReportSchema>;

export const reviewReportListQuerySchema = z.object({
  status: z.enum(reportStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type ReviewReportListQuery = z.infer<typeof reviewReportListQuerySchema>;

export const resolveReviewReportSchema = z.object({
  action: z.enum(['hide', 'keep']),
  note: z.string().trim().max(500).optional(),
});
export type ResolveReviewReportInput = z.infer<typeof resolveReviewReportSchema>;
