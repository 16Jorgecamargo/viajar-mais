import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { AdminPartnerDto, AdminPartnerListQueryDto, AdminPartnerPageDto, RejectPartnerDto } from './dto/partners.dto';
import { PartnersService } from './partners.service';

@ApiTags('admin-partners')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/partners')
export class AdminPartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get()
  @ZodResponse({ type: AdminPartnerPageDto })
  list(@Query() query: AdminPartnerListQueryDto) {
    return this.partnersService.list(query.status, query.page, query.pageSize);
  }

  @Get(':id')
  @ZodResponse({ type: AdminPartnerDto })
  get(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.partnersService.get(id);
  }

  @Post(':id/approve')
  @Audited('partner.approve', 'partner_profile')
  @ZodResponse({ status: HttpStatus.OK, type: AdminPartnerDto })
  approve(@CurrentUser() admin: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.partnersService.approve(admin.id, id);
  }

  @Post(':id/reject')
  @Audited('partner.reject', 'partner_profile')
  @ZodResponse({ status: HttpStatus.OK, type: AdminPartnerDto })
  reject(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: RejectPartnerDto,
  ) {
    return this.partnersService.reject(admin.id, id, body);
  }
}
