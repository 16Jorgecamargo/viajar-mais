import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { SavedCardDto, SavedCardInputDto, SavedCardListDto, SavedCardUpdateDto } from './dto/payments.dto';
import { SavedCardsService } from './saved-cards.service';

@ApiTags('payments')
@ApiCookieAuth('vj_access')
@Controller('users/me/cards')
export class SavedCardsController {
  constructor(private readonly savedCardsService: SavedCardsService) {}

  @Get()
  @ZodResponse({ type: SavedCardListDto })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.savedCardsService.list(user.id);
  }

  @Post()
  @ZodResponse({ status: HttpStatus.CREATED, type: SavedCardDto })
  add(@CurrentUser() user: AuthenticatedUser, @Body() body: SavedCardInputDto) {
    return this.savedCardsService.add(user.id, body);
  }

  @Patch(':id')
  @ZodResponse({ type: SavedCardDto })
  rename(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string, @Body() body: SavedCardUpdateDto) {
    return this.savedCardsService.rename(user.id, id, body.nickname);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Cartão removido' })
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    await this.savedCardsService.remove(user.id, id);
  }
}
