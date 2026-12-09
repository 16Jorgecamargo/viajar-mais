import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { ExperienceDetailDto, ExperienceListQueryDto, ExperiencePageDto } from './dto/experiences.dto';
import { ExperiencesService } from './experiences.service';

@ApiTags('experiences')
@Public()
@Controller('experiences')
export class ExperiencesController {
  constructor(private readonly experiencesService: ExperiencesService) {}

  @Get()
  @ZodResponse({ type: ExperiencePageDto })
  list(@Query() query: ExperienceListQueryDto) {
    return this.experiencesService.list(query);
  }

  @Get(':slug')
  @ZodResponse({ type: ExperienceDetailDto })
  detail(@Param('slug') slug: string) {
    return this.experiencesService.detail(slug);
  }
}
