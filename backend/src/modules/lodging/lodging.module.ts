import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { MediaModule } from '../media/media.module';
import { AccommodationModerationService } from './accommodation-moderation.service';
import { AccommodationSearchRepository } from './accommodation-search.repository';
import { AccommodationsController } from './accommodations.controller';
import { AccommodationsRepository } from './accommodations.repository';
import { AccommodationsService } from './accommodations.service';
import { AdminAccommodationsController } from './admin-accommodations.controller';
import { PartnerAccommodationsController } from './partner-accommodations.controller';
import { PartnerAccommodationsService } from './partner-accommodations.service';
import { UnitsService } from './units.service';

@Module({
  imports: [CatalogModule, MediaModule],
  controllers: [AccommodationsController, PartnerAccommodationsController, AdminAccommodationsController],
  providers: [
    AccommodationSearchRepository,
    AccommodationsRepository,
    AccommodationsService,
    PartnerAccommodationsService,
    UnitsService,
    AccommodationModerationService,
  ],
  exports: [AccommodationsService],
})
export class LodgingModule {}
