import {
  adminTransactionListQuerySchema,
  adminTransactionSchema,
  paginatedSchema,
  paymentListQuerySchema,
  paymentResultSchema,
  paymentTransactionSchema,
  payReservationSchema,
  receiptSchema,
  savedCardInputSchema,
  savedCardListSchema,
  savedCardSchema,
  savedCardUpdateSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class PayReservationDto extends createZodDto(payReservationSchema) {}
export class PaymentResultDto extends createZodDto(paymentResultSchema) {}
export class ReceiptDto extends createZodDto(receiptSchema) {}
export class PaymentListQueryDto extends createZodDto(paymentListQuerySchema) {}
export class PaymentPageDto extends createZodDto(paginatedSchema(paymentTransactionSchema)) {}
export class AdminTransactionListQueryDto extends createZodDto(adminTransactionListQuerySchema) {}
export class AdminTransactionPageDto extends createZodDto(paginatedSchema(adminTransactionSchema)) {}
export class SavedCardDto extends createZodDto(savedCardSchema) {}
export class SavedCardListDto extends createZodDto(savedCardListSchema) {}
export class SavedCardInputDto extends createZodDto(savedCardInputSchema) {}
export class SavedCardUpdateDto extends createZodDto(savedCardUpdateSchema) {}
