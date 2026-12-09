import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { AccommodationsService } from './accommodations.service';
import {
  AccommodationDetailDto,
  AccommodationListQueryDto,
  AccommodationPageDto,
  AvailabilityCalendarDto,
  AvailabilityQueryDto,
  StayQueryDto,
} from './dto/lodging.dto';

@ApiTags('accommodations')
@Public()
@Controller('accommodations')
export class AccommodationsController {
  constructor(private readonly accommodationsService: AccommodationsService) {}

  @Get()
  @ZodResponse({ type: AccommodationPageDto })
  list(@Query() query: AccommodationListQueryDto) {
    return this.accommodationsService.list(query);
  }

  @Get(':slug')
  @ZodResponse({ type: AccommodationDetailDto })
  detail(@Param('slug') slug: string, @Query() query: StayQueryDto) {
    return this.accommodationsService.detail(slug, query);
  }

  @Get(':slug/availability')
  @ZodResponse({ type: AvailabilityCalendarDto })
  availability(@Param('slug') slug: string, @Query() query: AvailabilityQueryDto) {
    return this.accommodationsService.availability(slug, query);
  }
}
