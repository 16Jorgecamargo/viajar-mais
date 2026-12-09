import { Module } from '@nestjs/common';
import { AdminCatalogController } from './admin-catalog.controller';
import { CatalogController } from './catalog.controller';
import { CatalogRepository } from './catalog.repository';
import { CatalogService } from './catalog.service';
import { ApprovedPartnerGuard } from './partner-access';

@Module({
  controllers: [CatalogController, AdminCatalogController],
  providers: [CatalogRepository, CatalogService, ApprovedPartnerGuard],
  exports: [CatalogService, ApprovedPartnerGuard],
})
export class CatalogModule {}
