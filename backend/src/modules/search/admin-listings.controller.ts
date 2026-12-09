import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminListingPageDto, AdminListingQueryDto } from './dto/search.dto';
import { SearchService } from './search.service';

@ApiTags('admin-listings')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/listings')
export class AdminListingsController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ZodResponse({ type: AdminListingPageDto })
  list(@Query() query: AdminListingQueryDto) {
    return this.searchService.adminListings(query);
  }
}
