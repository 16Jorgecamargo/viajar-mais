import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiCookieAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DomainException } from '../../common/errors/domain.exception';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { SessionCookies } from '../auth/session-cookies.service';
import {
  AvatarResponseDto,
  InterestsResponseDto,
  UpdateInterestsDto,
  UpdateProfileDto,
  UserProfileDto,
} from './dto/users.dto';
import { isAllowedImageType, MAX_IMAGE_BYTES } from './image-upload';
import { UploadedImage, UsersService } from './users.service';

@ApiTags('users')
@ApiCookieAuth('vj_access')
@Controller('users/me')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly sessionCookies: SessionCookies,
  ) {}

  @Get('profile')
  @ZodResponse({ type: UserProfileDto })
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getProfile(user.id);
  }

  @Patch('profile')
  @ZodResponse({ type: UserProfileDto })
  updateProfile(@CurrentUser() user: AuthenticatedUser, @Body() body: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, body);
  }

  @Post('avatar')
  @HttpCode(HttpStatus.OK)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } }, required: ['file'] },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (isAllowedImageType(file.mimetype)) {
          callback(null, true);
          return;
        }
        callback(
          new DomainException('UPLOAD_INVALID', 'Envie uma imagem JPEG, PNG ou WebP.', HttpStatus.BAD_REQUEST),
          false,
        );
      },
    }),
  )
  @ZodResponse({ status: HttpStatus.OK, type: AvatarResponseDto })
  uploadAvatar(@CurrentUser() user: AuthenticatedUser, @UploadedFile() file: UploadedImage | undefined) {
    return this.usersService.updateAvatar(user.id, file);
  }

  @Get('interests')
  @ZodResponse({ type: InterestsResponseDto })
  getInterests(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getInterests(user.id);
  }

  @Put('interests')
  @ZodResponse({ type: InterestsResponseDto })
  replaceInterests(@CurrentUser() user: AuthenticatedUser, @Body() body: UpdateInterestsDto) {
    return this.usersService.replaceInterests(user.id, body);
  }

  @Get('export')
  @ApiOkResponse({ description: 'Exportação dos dados pessoais em JSON (LGPD)' })
  exportData(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.exportData(user.id);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Conta anonimizada e sessões encerradas' })
  async deleteAccount(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) response: Response) {
    await this.usersService.deleteAccount(user.id);
    this.sessionCookies.clear(response);
  }
}
