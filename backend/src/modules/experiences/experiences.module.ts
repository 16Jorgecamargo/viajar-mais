import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { MediaModule } from '../media/media.module';
import { AdminExperiencesController } from './admin-experiences.controller';
import { ExperienceModerationService } from './experience-moderation.service';
import { ExperienceSearchRepository } from './experience-search.repository';
import { ExperiencesController } from './experiences.controller';
import { ExperiencesRepository } from './experiences.repository';
import { ExperiencesService } from './experiences.service';
import { PartnerExperiencesController } from './partner-experiences.controller';
import { PartnerExperiencesService } from './partner-experiences.service';
import { SessionsService } from './sessions.service';

@Module({
  imports: [CatalogModule, MediaModule],
  controllers: [ExperiencesController, PartnerExperiencesController, AdminExperiencesController],
  providers: [
    ExperienceSearchRepository,
    ExperiencesRepository,
    ExperiencesService,
    PartnerExperiencesService,
    SessionsService,
    ExperienceModerationService,
  ],
  exports: [ExperiencesService],
})
export class ExperiencesModule {}
