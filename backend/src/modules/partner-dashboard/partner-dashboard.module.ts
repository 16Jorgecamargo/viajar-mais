import { Module } from '@nestjs/common';
import { ReportingRepository } from '../admin/reporting/reporting.repository';
import { PartnerDashboardController } from './partner-dashboard.controller';
import { PartnerDashboardRepository } from './partner-dashboard.repository';
import { PartnerDashboardService } from './partner-dashboard.service';

@Module({
  controllers: [PartnerDashboardController],
  providers: [PartnerDashboardRepository, PartnerDashboardService, ReportingRepository],
})
export class PartnerDashboardModule {}
