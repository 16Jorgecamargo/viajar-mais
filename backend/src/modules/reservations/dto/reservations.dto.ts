import {
  adminReservationListQuerySchema,
  cancellationPreviewSchema,
  cancelReservationSchema,
  changeReservationSchema,
  createReservationSchema,
  paginatedSchema,
  partnerReservationListQuerySchema,
  quoteRequestSchema,
  quoteResponseSchema,
  reservationDetailSchema,
  reservationListQuerySchema,
  reservationSummarySchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class QuoteRequestDto extends createZodDto(quoteRequestSchema) {}
export class QuoteResponseDto extends createZodDto(quoteResponseSchema) {}
export class CreateReservationDto extends createZodDto(createReservationSchema) {}
export class ChangeReservationDto extends createZodDto(changeReservationSchema) {}
export class CancelReservationDto extends createZodDto(cancelReservationSchema) {}
export class ReservationListQueryDto extends createZodDto(reservationListQuerySchema) {}
export class PartnerReservationListQueryDto extends createZodDto(partnerReservationListQuerySchema) {}
export class AdminReservationListQueryDto extends createZodDto(adminReservationListQuerySchema) {}
export class ReservationDetailDto extends createZodDto(reservationDetailSchema) {}
export class ReservationPageDto extends createZodDto(paginatedSchema(reservationSummarySchema)) {}
export class CancellationPreviewDto extends createZodDto(cancellationPreviewSchema) {}
