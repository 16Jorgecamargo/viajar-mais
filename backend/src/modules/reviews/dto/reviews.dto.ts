import {
  createReviewSchema,
  messageResponseSchema,
  paginatedSchema,
  paginationQuerySchema,
  pendingReviewSchema,
  replyReviewSchema,
  reportReviewSchema,
  resolveReviewReportSchema,
  reviewListQuerySchema,
  reviewReportListQuerySchema,
  reviewReportSchema,
  reviewSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class CreateReviewDto extends createZodDto(createReviewSchema) {}
export class ReviewDto extends createZodDto(reviewSchema) {}
export class ReviewPageDto extends createZodDto(paginatedSchema(reviewSchema)) {}
export class ReviewListQueryDto extends createZodDto(reviewListQuerySchema) {}
export class ReviewPaginationQueryDto extends createZodDto(paginationQuerySchema) {}
export class PendingReviewListDto extends createZodDto(z.array(pendingReviewSchema)) {}
export class ReplyReviewDto extends createZodDto(replyReviewSchema) {}
export class ReportReviewDto extends createZodDto(reportReviewSchema) {}
export class ReviewMessageDto extends createZodDto(messageResponseSchema) {}
export class ReviewReportDto extends createZodDto(reviewReportSchema) {}
export class ReviewReportPageDto extends createZodDto(paginatedSchema(reviewReportSchema)) {}
export class ReviewReportListQueryDto extends createZodDto(reviewReportListQuerySchema) {}
export class ResolveReviewReportDto extends createZodDto(resolveReviewReportSchema) {}
