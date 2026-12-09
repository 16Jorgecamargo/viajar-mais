import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { ArticleDto, ArticleListQueryDto, ArticleSummaryPageDto } from './dto/content.dto';
import { ArticlesService } from './articles.service';

@ApiTags('articles')
@Public()
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  @ZodResponse({ type: ArticleSummaryPageDto })
  list(@Query() query: ArticleListQueryDto) {
    return this.articlesService.listPublished(query);
  }

  @Get(':slug')
  @ZodResponse({ type: ArticleDto })
  detail(@Param('slug') slug: string) {
    return this.articlesService.findPublished(slug);
  }
}
