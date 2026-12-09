import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import {
  CreateReviewDto,
  PendingReviewListDto,
  ReplyReviewDto,
  ReportReviewDto,
  ReviewDto,
  ReviewListQueryDto,
  ReviewMessageDto,
  ReviewPageDto,
  ReviewPaginationQueryDto,
} from './dto/reviews.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('accommodation/:id')
  @ZodResponse({ type: ReviewPageDto })
  forAccommodation(@Param('id', new ParseUUIDPipe()) id: string, @Query() query: ReviewListQueryDto) {
    return this.reviewsService.listForAccommodation(id, query);
  }

  @Public()
  @Get('experience/:id')
  @ZodResponse({ type: ReviewPageDto })
  forExperience(@Param('id', new ParseUUIDPipe()) id: string, @Query() query: ReviewListQueryDto) {
    return this.reviewsService.listForExperience(id, query);
  }

  @ApiCookieAuth('vj_access')
  @Post()
  @ZodResponse({ status: HttpStatus.CREATED, type: ReviewDto })
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateReviewDto) {
    return this.reviewsService.create(user.id, body);
  }

  @ApiCookieAuth('vj_access')
  @Get('mine')
  @ZodResponse({ type: ReviewPageDto })
  mine(@CurrentUser() user: AuthenticatedUser, @Query() query: ReviewPaginationQueryDto) {
    return this.reviewsService.mine(user.id, query.page, query.pageSize);
  }

  @ApiCookieAuth('vj_access')
  @Get('pending')
  @ZodResponse({ type: PendingReviewListDto })
  pending(@CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.pending(user.id);
  }

  @ApiCookieAuth('vj_access')
  @Post(':id/reply')
  @ZodResponse({ status: HttpStatus.OK, type: ReviewDto })
  reply(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ReplyReviewDto,
  ) {
    return this.reviewsService.reply(user.id, id, body);
  }

  @ApiCookieAuth('vj_access')
  @Post(':id/report')
  @ZodResponse({ status: HttpStatus.CREATED, type: ReviewMessageDto })
  report(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ReportReviewDto,
  ) {
    return this.reviewsService.report(user.id, id, body);
  }
}
