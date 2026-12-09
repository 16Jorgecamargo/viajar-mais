import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminPromotionListQueryDto, CreatePromotionDto, PromotionDto, PromotionPageDto, UpdatePromotionDto } from './dto/content.dto';
import { PromotionsService } from './promotions.service';

@ApiTags('admin-promotions')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/promotions')
export class AdminPromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get()
  @ZodResponse({ type: PromotionPageDto })
  list(@Query() query: AdminPromotionListQueryDto) {
    return this.promotionsService.list(query);
  }

  @Post()
  @Audited('promotion.create', 'promotion')
  @ZodResponse({ status: HttpStatus.CREATED, type: PromotionDto })
  create(@Body() body: CreatePromotionDto) {
    return this.promotionsService.create(body);
  }

  @Patch(':id')
  @Audited('promotion.update', 'promotion')
  @ZodResponse({ type: PromotionDto })
  update(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: UpdatePromotionDto) {
    return this.promotionsService.update(id, body);
  }

  @Delete(':id')
  @Audited('promotion.delete', 'promotion')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.promotionsService.remove(id);
  }
}
