import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminReservationListQueryDto, ReservationPageDto } from './dto/reservations.dto';
import { ReservationsService } from './reservations.service';

@ApiTags('admin-reservations')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/reservations')
export class AdminReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get()
  @ZodResponse({ type: ReservationPageDto })
  list(@Query() query: AdminReservationListQueryDto) {
    return this.reservationsService.listForAdmin(query);
  }
}
