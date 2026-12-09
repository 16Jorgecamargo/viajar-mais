import { Body, Controller, Get, Patch, Query, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { sendCsv } from '../admin/reporting/csv-response';
import { csvFileName, reservationReportCsv } from '../admin/reporting/report-csv';
import {
  PartnerDashboardDto,
  PartnerOwnProfileDto,
  PartnerReportDto,
  PartnerReportQueryDto,
  UpdatePartnerProfileDto,
} from './dto/partner-dashboard.dto';
import { PartnerDashboardService } from './partner-dashboard.service';

@ApiTags('partner')
@ApiCookieAuth('vj_access')
@Roles('lodging_owner', 'experience_provider')
@Controller('partner')
export class PartnerDashboardController {
  constructor(private readonly dashboardService: PartnerDashboardService) {}

  @Get('dashboard')
  @ZodResponse({ type: PartnerDashboardDto })
  dashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.dashboard(user.id);
  }

  @Get('reports')
  @ApiProduces('application/json', 'text/csv')
  @ApiOkResponse({ type: PartnerReportDto })
  async report(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PartnerReportQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const report = await this.dashboardService.report(user.id, query.from, query.to);
    if (query.format === 'csv') {
      return sendCsv(response, csvFileName('minhas-reservas', query.from, query.to), reservationReportCsv(report.rows, false));
    }
    return report;
  }

  @Get('profile')
  @ZodResponse({ type: PartnerOwnProfileDto })
  profile(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.profile(user.id);
  }

  @Patch('profile')
  @ZodResponse({ type: PartnerOwnProfileDto })
  updateProfile(@CurrentUser() user: AuthenticatedUser, @Body() body: UpdatePartnerProfileDto) {
    return this.dashboardService.updateProfile(user.id, body);
  }
}
