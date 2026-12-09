import { Body, Controller, Get, HttpStatus, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { reservationDetailSchema } from '@viajar/contracts';
import { Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import {
  CancellationPreviewDto,
  CancelReservationDto,
  ChangeReservationDto,
  CreateReservationDto,
  QuoteRequestDto,
  QuoteResponseDto,
  ReservationDetailDto,
  ReservationListQueryDto,
  ReservationPageDto,
} from './dto/reservations.dto';
import { ReservationsService } from './reservations.service';

@ApiTags('reservations')
@ApiCookieAuth('vj_access')
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post('quote')
  @ZodResponse({ status: HttpStatus.OK, type: QuoteResponseDto })
  quote(@CurrentUser() user: AuthenticatedUser, @Body() body: QuoteRequestDto) {
    return this.reservationsService.quote(user.id, body);
  }

  @Post()
  @ApiCreatedResponse({ type: ReservationDetailDto, description: 'Reserva criada' })
  @ApiOkResponse({ type: ReservationDetailDto, description: 'Mesma chave de idempotência: devolve a reserva existente' })
  async create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateReservationDto, @Res() response: Response) {
    const result = await this.reservationsService.create(user, body);
    response
      .status(result.created ? HttpStatus.CREATED : HttpStatus.OK)
      .json(reservationDetailSchema.parse(result.reservation));
  }

  @Get()
  @ZodResponse({ type: ReservationPageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ReservationListQueryDto) {
    return this.reservationsService.listMine(user.id, query);
  }

  @Get(':code')
  @ZodResponse({ type: ReservationDetailDto })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string) {
    return this.reservationsService.detail(user, code);
  }

  @Get(':code/cancellation-preview')
  @ZodResponse({ type: CancellationPreviewDto })
  cancellationPreview(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string) {
    return this.reservationsService.cancellationPreview(user, code);
  }

  @Post(':code/cancel')
  @ZodResponse({ status: HttpStatus.OK, type: ReservationDetailDto })
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string, @Body() body: CancelReservationDto) {
    return this.reservationsService.cancel(user, code, body);
  }

  @Patch(':code/change')
  @ZodResponse({ type: ReservationDetailDto })
  change(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string, @Body() body: ChangeReservationDto) {
    return this.reservationsService.change(user, code, body);
  }
}
