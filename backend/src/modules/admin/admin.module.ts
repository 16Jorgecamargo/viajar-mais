import { Module } from '@nestjs/common';
import { AdminAuditService } from './admin-audit.service';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminReportsService } from './admin-reports.service';
import { AdminUsersService } from './admin-users.service';
import { AdminController } from './admin.controller';
import { AdminRepository } from './admin.repository';
import { ReportingRepository } from './reporting/reporting.repository';

@Module({
  controllers: [AdminController],
  providers: [AdminRepository, ReportingRepository, AdminDashboardService, AdminUsersService, AdminReportsService, AdminAuditService],
})
export class AdminModule {}
