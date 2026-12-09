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
  Put,
  Query,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { PhotoDto, PhotoListDto, PhotoUploadFieldsDto, ReorderPhotosDto } from '../catalog/dto/catalog.dto';
import { ApprovedPartner, ApprovedPartnerGuard, CurrentPartner, RequirePartner } from '../catalog/partner-access';
import { ImageUpload } from '../media/image-upload.decorator';
import { ImageFile } from '../media/image-storage.service';
import {
  AccommodationInputDto,
  AvailabilityCalendarDto,
  AvailabilityRangeResultDto,
  AvailabilityRangeUpdateDto,
  CalendarRangeQueryDto,
  ListingStatusFilterDto,
  PartnerAccommodationDto,
  PartnerAccommodationPageDto,
  PartnerUnitDto,
  PartnerUnitListDto,
  SetAmenitiesDto,
  UnitInputDto,
  UpdateAccommodationDto,
  UpdateUnitDto,
} from './dto/lodging.dto';
import { PartnerAccommodationsService } from './partner-accommodations.service';
import { UnitsService } from './units.service';

const uuid = () => new ParseUUIDPipe();

@ApiTags('partner-accommodations')
@ApiCookieAuth('vj_access')
@RequirePartner('lodging')
@UseGuards(ApprovedPartnerGuard)
@Controller('partner')
export class PartnerAccommodationsController {
  constructor(
    private readonly accommodationsService: PartnerAccommodationsService,
    private readonly unitsService: UnitsService,
  ) {}

  @Get('accommodations')
  @ZodResponse({ type: PartnerAccommodationPageDto })
  list(@CurrentPartner() partner: ApprovedPartner, @Query() query: ListingStatusFilterDto) {
    return this.accommodationsService.list(partner, query.status, query.page, query.pageSize);
  }

  @Post('accommodations')
  @ZodResponse({ status: HttpStatus.CREATED, type: PartnerAccommodationDto })
  create(@CurrentPartner() partner: ApprovedPartner, @Body() body: AccommodationInputDto) {
    return this.accommodationsService.create(partner, body);
  }

  @Get('accommodations/:id')
  @ZodResponse({ type: PartnerAccommodationDto })
  get(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.accommodationsService.get(partner, id);
  }

  @Patch('accommodations/:id')
  @ZodResponse({ type: PartnerAccommodationDto })
  update(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: UpdateAccommodationDto) {
    return this.accommodationsService.update(partner, id, body);
  }

  @Delete('accommodations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Hospedagem excluída (exclusão lógica)' })
  remove(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.accommodationsService.remove(partner, id);
  }

  @Post('accommodations/:id/submit')
  @ZodResponse({ status: HttpStatus.OK, type: PartnerAccommodationDto })
  submit(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.accommodationsService.submit(partner, id);
  }

  @Put('accommodations/:id/amenities')
  @ZodResponse({ type: PartnerAccommodationDto })
  setAmenities(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: SetAmenitiesDto) {
    return this.accommodationsService.setAmenities(partner, id, body);
  }

  @Get('accommodations/:id/photos')
  @ZodResponse({ type: PhotoListDto })
  photos(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.accommodationsService.listPhotos(partner, id);
  }

  @Post('accommodations/:id/photos')
  @ImageUpload()
  @ZodResponse({ status: HttpStatus.CREATED, type: PhotoDto })
  addPhoto(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @UploadedFile() file: ImageFile | undefined,
    @Body() body: PhotoUploadFieldsDto,
  ) {
    return this.accommodationsService.addPhoto(partner, id, file, body.alt);
  }

  @Patch('accommodations/:id/photos/order')
  @ZodResponse({ type: PhotoListDto })
  reorderPhotos(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: ReorderPhotosDto) {
    return this.accommodationsService.reorderPhotos(partner, id, body);
  }

  @Delete('accommodations/:id/photos/:photoId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Foto removida' })
  removePhoto(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('photoId', uuid()) photoId: string,
  ) {
    return this.accommodationsService.removePhoto(partner, id, photoId);
  }

  @Get('accommodations/:id/units')
  @ZodResponse({ type: PartnerUnitListDto })
  units(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string) {
    return this.unitsService.list(partner, id);
  }

  @Post('accommodations/:id/units')
  @ZodResponse({ status: HttpStatus.CREATED, type: PartnerUnitDto })
  createUnit(@CurrentPartner() partner: ApprovedPartner, @Param('id', uuid()) id: string, @Body() body: UnitInputDto) {
    return this.unitsService.create(partner, id, body);
  }

  @Get('accommodations/:id/units/:unitId')
  @ZodResponse({ type: PartnerUnitDto })
  unit(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('unitId', uuid()) unitId: string,
  ) {
    return this.unitsService.get(partner, id, unitId);
  }

  @Patch('accommodations/:id/units/:unitId')
  @ZodResponse({ type: PartnerUnitDto })
  updateUnit(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('unitId', uuid()) unitId: string,
    @Body() body: UpdateUnitDto,
  ) {
    return this.unitsService.update(partner, id, unitId, body);
  }

  @Delete('accommodations/:id/units/:unitId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Acomodação excluída ou desativada quando já tem histórico de reservas' })
  removeUnit(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('id', uuid()) id: string,
    @Param('unitId', uuid()) unitId: string,
  ) {
    return this.unitsService.remove(partner, id, unitId);
  }

  @Get('units/:unitId/availability')
  @ZodResponse({ type: AvailabilityCalendarDto })
  calendar(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('unitId', uuid()) unitId: string,
    @Query() query: CalendarRangeQueryDto,
  ) {
    return this.unitsService.calendar(partner, unitId, query.from, query.to);
  }

  @Put('units/:unitId/availability')
  @ZodResponse({ type: AvailabilityRangeResultDto })
  updateAvailability(
    @CurrentPartner() partner: ApprovedPartner,
    @Param('unitId', uuid()) unitId: string,
    @Body() body: AvailabilityRangeUpdateDto,
  ) {
    return this.unitsService.updateAvailability(partner, unitId, body);
  }
}
