import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { ReviewPageDto, ReviewPaginationQueryDto } from './dto/reviews.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('partner-reviews')
@ApiCookieAuth('vj_access')
@Roles('lodging_owner', 'experience_provider')
@Controller('partner/reviews')
export class PartnerReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @ZodResponse({ type: ReviewPageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ReviewPaginationQueryDto) {
    return this.reviewsService.forPartner(user.id, query.page, query.pageSize);
  }
}
