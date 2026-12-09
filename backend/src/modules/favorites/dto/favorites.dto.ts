import {
  addFavoriteSchema,
  favoriteIdsSchema,
  favoriteListQuerySchema,
  favoriteParamsSchema,
  favoriteSchema,
  paginatedSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class AddFavoriteDto extends createZodDto(addFavoriteSchema) {}
export class FavoriteParamsDto extends createZodDto(favoriteParamsSchema) {}
export class FavoriteListQueryDto extends createZodDto(favoriteListQuerySchema) {}
export class FavoriteDto extends createZodDto(favoriteSchema) {}
export class FavoritePageDto extends createZodDto(paginatedSchema(favoriteSchema)) {}
export class FavoriteIdsDto extends createZodDto(favoriteIdsSchema) {}
