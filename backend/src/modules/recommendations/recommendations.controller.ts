import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedRequest } from '../../common/http/authenticated-request';
import { RecommendationListDto, RecommendationQueryDto } from './dto/recommendations.dto';
import { RecommendationsService } from './recommendations.service';

@ApiTags('recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  @Public()
  @Get()
  @ZodResponse({ type: RecommendationListDto })
  list(@Req() request: AuthenticatedRequest, @Query() query: RecommendationQueryDto) {
    return this.recommendationsService.recommend(request.user?.id ?? null, query.type, query.limit);
  }
}
