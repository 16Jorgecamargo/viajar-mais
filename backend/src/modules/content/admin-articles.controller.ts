import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { AdminArticleDto, AdminArticleListQueryDto, AdminArticlePageDto, CreateArticleDto, UpdateArticleDto } from './dto/content.dto';
import { ArticlesService } from './articles.service';

@ApiTags('admin-articles')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin/articles')
export class AdminArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  @ZodResponse({ type: AdminArticlePageDto })
  list(@Query() query: AdminArticleListQueryDto) {
    return this.articlesService.listAdmin(query);
  }

  @Get(':id')
  @ZodResponse({ type: AdminArticleDto })
  detail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.articlesService.findAdmin(id);
  }

  @Post()
  @Audited('article.create', 'article')
  @ZodResponse({ status: HttpStatus.CREATED, type: AdminArticleDto })
  create(@CurrentUser() admin: AuthenticatedUser, @Body() body: CreateArticleDto) {
    return this.articlesService.create(admin.id, body);
  }

  @Patch(':id')
  @Audited('article.update', 'article')
  @ZodResponse({ type: AdminArticleDto })
  update(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: UpdateArticleDto) {
    return this.articlesService.update(id, body);
  }

  @Delete(':id')
  @Audited('article.delete', 'article')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.articlesService.remove(id);
  }
}
