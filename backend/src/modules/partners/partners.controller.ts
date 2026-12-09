import { Body, Controller, Get, HttpStatus, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { MyPartnerResponseDto, PartnerApplicationDto, PartnerProfileDto } from './dto/partners.dto';
import { PartnersService } from './partners.service';

@ApiTags('partners')
@ApiCookieAuth('vj_access')
@Controller('partners')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Post('apply')
  @ZodResponse({ status: HttpStatus.CREATED, type: PartnerProfileDto })
  apply(@CurrentUser() user: AuthenticatedUser, @Body() body: PartnerApplicationDto) {
    return this.partnersService.apply(user.id, body);
  }

  @Get('me')
  @ZodResponse({ type: MyPartnerResponseDto })
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.partnersService.mine(user.id);
  }
}
