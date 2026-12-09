import {
  notificationListQuerySchema,
  notificationSchema,
  paginatedSchema,
  readAllResponseSchema,
  unreadCountSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class NotificationListQueryDto extends createZodDto(notificationListQuerySchema) {}
export class NotificationDto extends createZodDto(notificationSchema) {}
export class NotificationPageDto extends createZodDto(paginatedSchema(notificationSchema)) {}
export class UnreadCountDto extends createZodDto(unreadCountSchema) {}
export class ReadAllResponseDto extends createZodDto(readAllResponseSchema) {}
