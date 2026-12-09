import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { ExperiencesModule } from '../experiences/experiences.module';
import { LodgingModule } from '../lodging/lodging.module';
import { MediaModule } from '../media/media.module';
import { AdminGeoController } from './admin-geo.controller';
import { GeoController } from './geo.controller';
import { GeoRepository } from './geo.repository';
import { GeoService } from './geo.service';

@Module({
  imports: [CatalogModule, MediaModule, LodgingModule, ExperiencesModule],
  controllers: [GeoController, AdminGeoController],
  providers: [GeoRepository, GeoService],
})
export class GeoModule {}
