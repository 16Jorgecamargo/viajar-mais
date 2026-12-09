import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RejectListingDto, SuspendListingDto } from '../catalog/dto/catalog.dto';
import { ExperienceModerationService } from './experience-moderation.service';
import { AdminExperienceDto, PartnerExperienceDto } from './dto/experiences.dto';

@ApiTags('admin-listings')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/experiences')
export class AdminExperiencesController {
  constructor(private readonly moderationService: ExperienceModerationService) {}

  @Get(':id')
  @ZodResponse({ type: AdminExperienceDto })
  get(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.moderationService.detail(id);
  }

  @Post(':id/approve')
  @Audited('experience.approve', 'experience')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerExperienceDto })
  approve(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.moderationService.approve(id);
  }

  @Post(':id/reject')
  @Audited('experience.reject', 'experience')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerExperienceDto })
  reject(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: RejectListingDto) {
    return this.moderationService.reject(id, body);
  }

  @Post(':id/suspend')
  @Audited('experience.suspend', 'experience')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerExperienceDto })
  suspend(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: SuspendListingDto) {
    return this.moderationService.suspend(id, body);
  }

  @Post(':id/reinstate')
  @Audited('experience.reinstate', 'experience')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerExperienceDto })
  reinstate(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.moderationService.reinstate(id);
  }
}
