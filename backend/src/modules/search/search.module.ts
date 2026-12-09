import { Module } from '@nestjs/common';
import { ExperiencesModule } from '../experiences/experiences.module';
import { LodgingModule } from '../lodging/lodging.module';
import { AdminListingsController } from './admin-listings.controller';
import { ListingsRepository } from './listings.repository';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

@Module({
  imports: [LodgingModule, ExperiencesModule],
  controllers: [SearchController, AdminListingsController],
  providers: [SearchService, ListingsRepository],
})
export class SearchModule {}
