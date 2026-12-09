import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RejectListingDto, SuspendListingDto } from '../catalog/dto/catalog.dto';
import { AccommodationModerationService } from './accommodation-moderation.service';
import { PartnerAccommodationDto } from './dto/lodging.dto';

@ApiTags('admin-listings')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/accommodations')
export class AdminAccommodationsController {
  constructor(private readonly moderationService: AccommodationModerationService) {}

  @Get(':id')
  @ZodResponse({ type: PartnerAccommodationDto })
  get(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.moderationService.get(id);
  }

  @Post(':id/approve')
  @Audited('accommodation.approve', 'accommodation')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerAccommodationDto })
  approve(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.moderationService.approve(id);
  }

  @Post(':id/reject')
  @Audited('accommodation.reject', 'accommodation')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerAccommodationDto })
  reject(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: RejectListingDto) {
    return this.moderationService.reject(id, body);
  }

  @Post(':id/suspend')
  @Audited('accommodation.suspend', 'accommodation')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerAccommodationDto })
  suspend(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: SuspendListingDto) {
    return this.moderationService.suspend(id, body);
  }

  @Post(':id/reinstate')
  @Audited('accommodation.reinstate', 'accommodation')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerAccommodationDto })
  reinstate(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.moderationService.reinstate(id);
  }
}
