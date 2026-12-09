import {
  amenityListSchema,
  amenitySchema,
  categoryListQuerySchema,
  categoryListSchema,
  categorySchema,
  createAmenitySchema,
  createCategorySchema,
  photoListSchema,
  photoSchema,
  photoUploadFieldsSchema,
  rejectListingSchema,
  suspendListingSchema,
  reorderPhotosSchema,
  updateAmenitySchema,
  updateCategorySchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class CategoryDto extends createZodDto(categorySchema) {}
export class CategoryListDto extends createZodDto(categoryListSchema) {}
export class CategoryListQueryDto extends createZodDto(categoryListQuerySchema) {}
export class CreateCategoryDto extends createZodDto(createCategorySchema) {}
export class UpdateCategoryDto extends createZodDto(updateCategorySchema) {}
export class AmenityDto extends createZodDto(amenitySchema) {}
export class AmenityListDto extends createZodDto(amenityListSchema) {}
export class CreateAmenityDto extends createZodDto(createAmenitySchema) {}
export class UpdateAmenityDto extends createZodDto(updateAmenitySchema) {}
export class PhotoDto extends createZodDto(photoSchema) {}
export class PhotoListDto extends createZodDto(photoListSchema) {}
export class ReorderPhotosDto extends createZodDto(reorderPhotosSchema) {}
export class PhotoUploadFieldsDto extends createZodDto(photoUploadFieldsSchema) {}
export class RejectListingDto extends createZodDto(rejectListingSchema) {}
export class SuspendListingDto extends createZodDto(suspendListingSchema) {}
