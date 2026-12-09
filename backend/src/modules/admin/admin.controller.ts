import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Put, Query, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { AdminAuditService } from './admin-audit.service';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminReportsService } from './admin-reports.service';
import { AdminUsersService } from './admin-users.service';
import {
  AdminDashboardDto,
  AdminUserDto,
  AdminUserListQueryDto,
  AdminUserPageDto,
  AuditLogPageDto,
  AuditLogQueryDto,
  FinancialReportDto,
  ReportQueryDto,
  ReservationReportDto,
  UpdateUserRolesDto,
  UpdateUserStatusDto,
} from './dto/admin.dto';
import { sendCsv } from './reporting/csv-response';
import { csvFileName, financialReportCsv, reservationReportCsv } from './reporting/report-csv';

@ApiTags('admin')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly dashboardService: AdminDashboardService,
    private readonly usersService: AdminUsersService,
    private readonly reportsService: AdminReportsService,
    private readonly auditService: AdminAuditService,
  ) {}

  @Get('dashboard')
  @ZodResponse({ type: AdminDashboardDto })
  dashboard() {
    return this.dashboardService.dashboard();
  }

  @Get('users')
  @ZodResponse({ type: AdminUserPageDto })
  users(@Query() query: AdminUserListQueryDto) {
    return this.usersService.list(query);
  }

  @Patch('users/:id/status')
  @Audited('user.status_change', 'user')
  @ZodResponse({ type: AdminUserDto })
  updateStatus(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateUserStatusDto,
  ) {
    return this.usersService.updateStatus(admin.id, id, body);
  }

  @Put('users/:id/roles')
  @Audited('user.roles_update', 'user')
  @ZodResponse({ type: AdminUserDto })
  updateRoles(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateUserRolesDto,
  ) {
    return this.usersService.updateRoles(admin.id, id, body);
  }

  @Get('reports/reservations')
  @ApiProduces('application/json', 'text/csv')
  @ApiOkResponse({ type: ReservationReportDto })
  async reservationReport(@Query() query: ReportQueryDto, @Res({ passthrough: true }) response: Response) {
    const report = await this.reportsService.reservations(query.from, query.to);
    if (query.format === 'csv') {
      return sendCsv(response, csvFileName('reservas', query.from, query.to), reservationReportCsv(report.rows, true));
    }
    return report;
  }

  @Get('reports/financial')
  @ApiProduces('application/json', 'text/csv')
  @ApiOkResponse({ type: FinancialReportDto })
  async financialReport(@Query() query: ReportQueryDto, @Res({ passthrough: true }) response: Response) {
    const report = await this.reportsService.financial(query.from, query.to);
    if (query.format === 'csv') {
      return sendCsv(response, csvFileName('financeiro', query.from, query.to), financialReportCsv(report.rows));
    }
    return report;
  }

  @Get('audit-logs')
  @ZodResponse({ type: AuditLogPageDto })
  auditLogs(@Query() query: AuditLogQueryDto) {
    return this.auditService.list(query);
  }
}
