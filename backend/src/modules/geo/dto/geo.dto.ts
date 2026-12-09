import {
  adminDestinationListQuerySchema,
  adminDestinationSchema,
  createDestinationSchema,
  destinationDetailSchema,
  destinationListQuerySchema,
  destinationPageSchema,
  featureDestinationSchema,
  pointOfInterestInputSchema,
  pointOfInterestSchema,
  regionListSchema,
  regionSchema,
  updateDestinationSchema,
  updatePointOfInterestSchema,
  updateRegionSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class RegionDto extends createZodDto(regionSchema) {}
export class RegionListDto extends createZodDto(regionListSchema) {}
export class UpdateRegionDto extends createZodDto(updateRegionSchema) {}
export class DestinationListQueryDto extends createZodDto(destinationListQuerySchema) {}
export class AdminDestinationListQueryDto extends createZodDto(adminDestinationListQuerySchema) {}
export class DestinationPageDto extends createZodDto(destinationPageSchema) {}
export class DestinationDetailDto extends createZodDto(destinationDetailSchema) {}
export class AdminDestinationDto extends createZodDto(adminDestinationSchema) {}
export class CreateDestinationDto extends createZodDto(createDestinationSchema) {}
export class UpdateDestinationDto extends createZodDto(updateDestinationSchema) {}
export class FeatureDestinationDto extends createZodDto(featureDestinationSchema) {}
export class PointOfInterestDto extends createZodDto(pointOfInterestSchema) {}
export class PointOfInterestInputDto extends createZodDto(pointOfInterestInputSchema) {}
export class UpdatePointOfInterestDto extends createZodDto(updatePointOfInterestSchema) {}
