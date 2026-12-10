import { Body, Controller, Delete, Get, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  BenefitDto,
  BenefitInputDto,
  BenefitListQueryDto,
  BenefitPageDto,
  BenefitUpdateDto,
  CouponAnalyticsDto,
  CouponAnalyticsQueryDto,
  CouponDto,
  CouponInputDto,
  CouponListQueryDto,
  CouponPageDto,
  CouponUpdateDto,
} from './dto/loyalty.dto';
import { LoyaltyService } from './loyalty.service';

@ApiTags('admin-loyalty')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin')
export class AdminLoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get('benefits')
  @ZodResponse({ type: BenefitPageDto })
  listBenefits(@Query() query: BenefitListQueryDto) {
    return this.loyaltyService.adminListBenefits(query.active, query.page, query.pageSize);
  }

  @Post('benefits')
  @Audited('benefit.create', 'benefit')
  @ZodResponse({ status: HttpStatus.CREATED, type: BenefitDto })
  createBenefit(@Body() body: BenefitInputDto) {
    return this.loyaltyService.createBenefit(body);
  }

  @Patch('benefits/:id')
  @Audited('benefit.update', 'benefit')
  @ZodResponse({ type: BenefitDto })
  updateBenefit(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: BenefitUpdateDto) {
    return this.loyaltyService.updateBenefit(id, body);
  }

  @Delete('benefits/:id')
  @Audited('benefit.deactivate', 'benefit')
  @ZodResponse({ type: BenefitDto })
  deactivateBenefit(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.loyaltyService.deactivateBenefit(id);
  }

  @Get('coupons')
  @ZodResponse({ type: CouponPageDto })
  listCoupons(@Query() query: CouponListQueryDto) {
    return this.loyaltyService.adminListCoupons(query);
  }

  @Get('coupons/analytics')
  @ZodResponse({ type: CouponAnalyticsDto })
  couponAnalytics(@Query() query: CouponAnalyticsQueryDto) {
    return this.loyaltyService.couponAnalytics(query);
  }

  @Post('coupons')
  @Audited('coupon.create', 'coupon')
  @ZodResponse({ status: HttpStatus.CREATED, type: CouponDto })
  createCoupon(@Body() body: CouponInputDto) {
    return this.loyaltyService.createCoupon(body);
  }

  @Patch('coupons/:id')
  @Audited('coupon.update', 'coupon')
  @ZodResponse({ type: CouponDto })
  updateCoupon(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: CouponUpdateDto) {
    return this.loyaltyService.updateCoupon(id, body);
  }

  @Delete('coupons/:id')
  @Audited('coupon.deactivate', 'coupon')
  @ZodResponse({ type: CouponDto })
  deactivateCoupon(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.loyaltyService.deactivateCoupon(id);
  }
}
