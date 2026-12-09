import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { PromotionListDto } from './dto/content.dto';
import { PromotionsService } from './promotions.service';

@ApiTags('promotions')
@Public()
@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get('active')
  @ZodResponse({ type: PromotionListDto })
  async active() {
    return { data: await this.promotionsService.active() };
  }
}
