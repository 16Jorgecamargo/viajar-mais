import { Body, Controller, Get, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import {
  AdminTransactionListQueryDto,
  AdminTransactionPageDto,
  PaymentListQueryDto,
  PaymentPageDto,
  PaymentResultDto,
  PayReservationDto,
  ReceiptDto,
} from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@ApiCookieAuth('vj_access')
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('reservations/:code/pay')
  @ZodResponse({ status: HttpStatus.OK, type: PaymentResultDto })
  pay(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string, @Body() body: PayReservationDto) {
    return this.paymentsService.pay(user, code, body);
  }

  @Get('reservations/:code/receipt')
  @ZodResponse({ type: ReceiptDto })
  receipt(@CurrentUser() user: AuthenticatedUser, @Param('code') code: string) {
    return this.paymentsService.receipt(user, code);
  }

  @Get('payments')
  @ZodResponse({ type: PaymentPageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: PaymentListQueryDto) {
    return this.paymentsService.listMine(user.id, query);
  }

  @Get('admin/transactions')
  @Roles('admin')
  @ZodResponse({ type: AdminTransactionPageDto })
  adminList(@Query() query: AdminTransactionListQueryDto) {
    return this.paymentsService.listForAdmin(query);
  }
}
