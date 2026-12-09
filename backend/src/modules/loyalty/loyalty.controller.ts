import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import {
  BenefitListDto,
  CouponListDto,
  LoyaltyAccountDto,
  LoyaltyTransactionListQueryDto,
  LoyaltyTransactionPageDto,
  RedeemBenefitResultDto,
} from './dto/loyalty.dto';
import { LoyaltyService } from './loyalty.service';

@ApiTags('loyalty')
@ApiCookieAuth('vj_access')
@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get('account')
  @ZodResponse({ type: LoyaltyAccountDto })
  account(@CurrentUser() user: AuthenticatedUser) {
    return this.loyaltyService.account(user.id);
  }

  @Get('transactions')
  @ZodResponse({ type: LoyaltyTransactionPageDto })
  transactions(@CurrentUser() user: AuthenticatedUser, @Query() query: LoyaltyTransactionListQueryDto) {
    return this.loyaltyService.transactions(user.id, query.type, query.page, query.pageSize);
  }

  @Public()
  @Get('benefits')
  @ZodResponse({ type: BenefitListDto })
  benefits() {
    return this.loyaltyService.activeBenefits();
  }

  @Get('coupons')
  @ZodResponse({ type: CouponListDto })
  coupons(@CurrentUser() user: AuthenticatedUser) {
    return this.loyaltyService.myCoupons(user.id);
  }

  @Post('benefits/:id/redeem')
  @ZodResponse({ status: HttpStatus.CREATED, type: RedeemBenefitResultDto })
  redeem(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.loyaltyService.redeem(user.id, id);
  }
}
