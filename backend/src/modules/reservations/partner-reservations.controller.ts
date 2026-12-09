import { Body, Controller, Get, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import {
  CancelReservationDto,
  PartnerReservationListQueryDto,
  ReservationDetailDto,
  ReservationPageDto,
} from './dto/reservations.dto';
import { ReservationsService } from './reservations.service';

@ApiTags('partner-reservations')
@ApiCookieAuth('vj_access')
@Roles('lodging_owner', 'experience_provider')
@Controller('partner/reservations')
export class PartnerReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get()
  @ZodResponse({ type: ReservationPageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: PartnerReservationListQueryDto) {
    return this.reservationsService.listForPartner(user.id, query);
  }

  @Post(':code/complete')
  @ZodResponse({ status: HttpStatus.OK, type: ReservationDetailDto })
  complete(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string) {
    return this.reservationsService.partnerComplete(user, code);
  }

  @Post(':code/cancel')
  @ZodResponse({ status: HttpStatus.OK, type: ReservationDetailDto })
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string, @Body() body: CancelReservationDto) {
    return this.reservationsService.partnerCancel(user, code, body);
  }
}
