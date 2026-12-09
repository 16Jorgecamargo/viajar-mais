import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { PhotoDto, PhotoListDto, PhotoUploadFieldsDto, ReorderPhotosDto } from '../catalog/dto/catalog.dto';
import { ApprovedPartner, ApprovedPartnerGuard, CurrentPartner, RequirePartner } from '../catalog/partner-access';
import { ListingStatusFilterDto } from '../lodging/dto/lodging.dto';
import { ImageUpload } from '../media/image-upload.decorator';
import { ImageFile } from '../media/image-storage.service';
import {
  BulkSessionsDto,
  BulkSessionsResultDto,
  CreateSessionDto,
  ExperienceInputDto,
  PartnerExperienceDto,
  PartnerExperiencePageDto,
  PartnerSessionDto,
  PartnerSessionListDto,
  SessionParticipantsDto,
  SessionRangeQueryDto,
  UpdateExperienceDto,
  UpdateSessionDto,
} from './dto/experiences.dto';
import { PartnerExperiencesService } from './partner-experiences.service';
import { SessionsService } from './sessions.service';

const uuid = () => new ParseUUIDPipe();

@ApiTags('partner-experiences')
@ApiCookieAuth('vj_access')
@RequirePartner('experience')
@UseGuards(ApprovedPartnerGuard)
@Controller('partner/experiences')
export class PartnerExperiencesController {
  constructor(
    private readonly experiencesService: PartnerExperiencesService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Get()
  @ZodResponse({ type: PartnerExperiencePageDto })
  list(@CurrentPartner() partner: ApprovedPartner, @Query() query: ListingStatusFilterDto) {
    return this.experiencesService.list(partner, query.status, query.page, query.pageSize);
  }

  @Post()
  @ZodResponse({ status: HttpStatus.CREATED, type: PartnerExperienceDto })
  create(@CurrentPartner() partner: ApprovedPartner, @Body() body: ExperienceInputDto) {
    return this.experiencesService.create(partner, body);
  }

  @Get(':id')
  @ZodResponse({ type: PartnerExperienceDto })
  get(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.experiencesService.get(partner, id);
  }

  @Patch(':id')
  @ZodResponse({ type: PartnerExperienceDto })
  update(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: UpdateExperienceDto) {
    return this.experiencesService.update(partner, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Experiência excluída (exclusão lógica)' })
  remove(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.experiencesService.remove(partner, id);
  }

  @Post(':id/submit')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerExperienceDto })
  submit(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.experiencesService.submit(partner, id);
  }

  @Get(':id/photos')
  @ZodResponse({ type: PhotoListDto })
  photos(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.experiencesService.listPhotos(partner, id);
  }

  @Post(':id/photos')
  @ImageUpload()
  @ZodResponse({ status: HttpStatus.CREATED, type: PhotoDto })
  addPhoto(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @UploadedFile() file: ImageFile | undefined,
    @Body() body: PhotoUploadFieldsDto,
  ) {
    return this.experiencesService.addPhoto(partner, id, file, body.alt);
  }

  @Patch(':id/photos/order')
  @ZodResponse({ type: PhotoListDto })
  reorderPhotos(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: ReorderPhotosDto) {
    return this.experiencesService.reorderPhotos(partner, id, body);
  }

  @Delete(':id/photos/:photoId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Foto removida' })
  removePhoto(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('photoId', uuid()) photoId: string,
  ) {
    return this.experiencesService.removePhoto(partner, id, photoId);
  }

  @Get(':id/sessions')
  @ZodResponse({ type: PartnerSessionListDto })
  sessions(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Query() query: SessionRangeQueryDto) {
    return this.sessionsService.list(partner, id, query);
  }

  @Post(':id/sessions')
  @ZodResponse({ status: HttpStatus.CREATED, type: PartnerSessionDto })
  createSession(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: CreateSessionDto) {
    return this.sessionsService.create(partner, id, body);
  }

  @Post(':id/sessions/bulk')
  @ZodResponse({ status: HttpStatus.CREATED, type: BulkSessionsResultDto })
  bulkSessions(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: BulkSessionsDto) {
    return this.sessionsService.bulkCreate(partner, id, body);
  }

  @Patch(':id/sessions/:sessionId')
  @ZodResponse({ type: PartnerSessionDto })
  updateSession(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('sessionId', uuid()) sessionId: string,
    @Body() body: UpdateSessionDto,
  ) {
    return this.sessionsService.update(partner, id, sessionId, body);
  }

  @Post(':id/sessions/:sessionId/cancel')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerSessionDto })
  cancelSession(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('sessionId', uuid()) sessionId: string,
  ) {
    return this.sessionsService.cancel(partner, id, sessionId);
  }

  @Get(':id/sessions/:sessionId/participants')
  @ZodResponse({ type: SessionParticipantsDto })
  participants(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('sessionId', uuid()) sessionId: string,
  ) {
    return this.sessionsService.participants(partner, id, sessionId);
  }
}
