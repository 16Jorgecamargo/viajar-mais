import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { ResolveReviewReportDto, ReviewReportDto, ReviewReportListQueryDto, ReviewReportPageDto } from './dto/reviews.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('admin-reviews')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/review-reports')
export class AdminReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @ZodResponse({ type: ReviewReportPageDto })
  list(@Query() query: ReviewReportListQueryDto) {
    return this.reviewsService.listReports(query);
  }

  @Post(':id/resolve')
  @Audited('review_report.resolve', 'review_report')
  @ZodResponse({ status: HttpStatus.OK, type: ReviewReportDto })
  resolve(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ResolveReviewReportDto,
  ) {
    return this.reviewsService.resolveReport(admin.id, id, body);
  }
}
