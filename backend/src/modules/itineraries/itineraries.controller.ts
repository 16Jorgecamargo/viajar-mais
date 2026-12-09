import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import {
  CreateItineraryDto,
  CreateItineraryItemDto,
  ItineraryDayDto,
  ItineraryDayParamsDto,
  ItineraryDto,
  ItineraryItemDto,
  ItineraryItemListDto,
  ItineraryItemParamsDto,
  ItineraryListQueryDto,
  ItineraryPageDto,
  ItinerarySummaryDto,
  PublicItineraryDto,
  PublicItineraryPageDto,
  ReorderItineraryItemsDto,
  UpdateItineraryDayDto,
  UpdateItineraryDto,
  UpdateItineraryItemDto,
} from './dto/itineraries.dto';
import { ItinerariesService } from './itineraries.service';

@ApiTags('itineraries')
@ApiCookieAuth('vj_access')
@Controller('itineraries')
export class ItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Public()
  @Get('public')
  @ZodResponse({ type: PublicItineraryPageDto })
  listPublic(@Query() query: ItineraryListQueryDto) {
    return this.itinerariesService.listPublic(query.page, query.pageSize);
  }

  @Public()
  @Get('public/:slug')
  @ZodResponse({ type: PublicItineraryDto })
  publicDetail(@Param('slug') slug: string) {
    return this.itinerariesService.publicDetail(slug);
  }

  @Get()
  @ZodResponse({ type: ItineraryPageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ItineraryListQueryDto) {
    return this.itinerariesService.list(user.id, query.page, query.pageSize);
  }

  @Post()
  @ZodResponse({ status: HttpStatus.CREATED, type: ItineraryDto })
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateItineraryDto) {
    return this.itinerariesService.create(user.id, body);
  }

  @Patch(':id/items/reorder')
  @ZodResponse({ type: ItineraryDto })
  reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ReorderItineraryItemsDto,
  ) {
    return this.itinerariesService.reorder(user.id, id, body);
  }

  @Get(':id/summary')
  @ZodResponse({ type: ItinerarySummaryDto })
  summary(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.itinerariesService.summary(user.id, id);
  }

  @Get(':id')
  @ZodResponse({ type: ItineraryDto })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.itinerariesService.detail(user.id, id);
  }

  @Patch(':id')
  @ZodResponse({ type: ItineraryDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateItineraryDto,
  ) {
    return this.itinerariesService.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string) {
    await this.itinerariesService.remove(user.id, id);
  }

  @Patch(':id/days/:dayId')
  @ZodResponse({ type: ItineraryDayDto })
  updateDay(@CurrentUser() user: AuthenticatedUser, @Param() params: ItineraryDayParamsDto, @Body() body: UpdateItineraryDayDto) {
    return this.itinerariesService.updateDay(user.id, params.id, params.dayId, body);
  }

  @Get(':id/days/:dayId/items')
  @ZodResponse({ type: ItineraryItemListDto })
  async listItems(@CurrentUser() user: AuthenticatedUser, @Param() params: ItineraryDayParamsDto) {
    return { data: await this.itinerariesService.listItems(user.id, params.id, params.dayId) };
  }

  @Post(':id/days/:dayId/items')
  @ZodResponse({ status: HttpStatus.CREATED, type: ItineraryItemDto })
  createItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: ItineraryDayParamsDto,
    @Body() body: CreateItineraryItemDto,
  ) {
    return this.itinerariesService.createItem(user.id, params.id, params.dayId, body);
  }

  @Patch(':id/days/:dayId/items/:itemId')
  @ZodResponse({ type: ItineraryItemDto })
  updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: ItineraryItemParamsDto,
    @Body() body: UpdateItineraryItemDto,
  ) {
    return this.itinerariesService.updateItem(user.id, params.id, params.dayId, params.itemId, body);
  }

  @Delete(':id/days/:dayId/items/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async removeItem(@CurrentUser() user: AuthenticatedUser, @Param() params: ItineraryItemParamsDto) {
    await this.itinerariesService.removeItem(user.id, params.id, params.dayId, params.itemId);
  }
}
