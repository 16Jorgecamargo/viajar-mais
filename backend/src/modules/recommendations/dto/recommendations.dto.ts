import { recommendationListSchema, recommendationQuerySchema } from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class RecommendationQueryDto extends createZodDto(recommendationQuerySchema) {}
export class RecommendationListDto extends createZodDto(recommendationListSchema) {}
