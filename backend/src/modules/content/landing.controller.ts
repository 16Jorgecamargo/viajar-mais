import { Controller, Get, Header } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { LandingResponseDto } from './dto/content.dto';
import { LandingService } from './landing.service';

@ApiTags('landing')
@Public()
@Controller('public')
export class LandingController {
  constructor(private readonly landingService: LandingService) {}

  @Get('landing')
  @Header('Cache-Control', 'public, max-age=60')
  @ZodResponse({ type: LandingResponseDto })
  landing() {
    return this.landingService.landing();
  }
}
