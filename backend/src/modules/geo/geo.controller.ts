import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { DestinationDetailDto, DestinationListQueryDto, DestinationPageDto, RegionDto, RegionListDto } from './dto/geo.dto';
import { GeoService } from './geo.service';

@ApiTags('geo')
@Public()
@Controller()
export class GeoController {
  constructor(private readonly geoService: GeoService) {}

  @Get('regions')
  @ZodResponse({ type: RegionListDto })
  regions() {
    return this.geoService.listRegions();
  }

  @Get('regions/:code')
  @ZodResponse({ type: RegionDto })
  region(@Param('code') code: string) {
    return this.geoService.getRegion(code);
  }

  @Get('destinations')
  @ZodResponse({ type: DestinationPageDto })
  destinations(@Query() query: DestinationListQueryDto) {
    return this.geoService.listPublishedDestinations(query);
  }

  @Get('destinations/:slug')
  @ZodResponse({ type: DestinationDetailDto })
  destination(@Param('slug') slug: string) {
    return this.geoService.publicDestination(slug);
  }
}
