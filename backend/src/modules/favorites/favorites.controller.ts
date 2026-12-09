import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { AddFavoriteDto, FavoriteDto, FavoriteIdsDto, FavoriteListQueryDto, FavoritePageDto, FavoriteParamsDto } from './dto/favorites.dto';
import { FavoritesService } from './favorites.service';

@ApiTags('favorites')
@ApiCookieAuth('vj_access')
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @ZodResponse({ type: FavoritePageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: FavoriteListQueryDto) {
    return this.favoritesService.list(user.id, query.target, query.page, query.pageSize);
  }

  @Get('ids')
  @ZodResponse({ type: FavoriteIdsDto })
  ids(@CurrentUser() user: AuthenticatedUser) {
    return this.favoritesService.ids(user.id);
  }

  @Post()
  @ZodResponse({ status: HttpStatus.CREATED, type: FavoriteDto })
  add(@CurrentUser() user: AuthenticatedUser, @Body() body: AddFavoriteDto) {
    return this.favoritesService.add(user.id, body);
  }

  @Delete(':target/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async remove(@CurrentUser() user: AuthenticatedUser, @Param() params: FavoriteParamsDto) {
    await this.favoritesService.remove(user.id, params.target, params.id);
  }
}
