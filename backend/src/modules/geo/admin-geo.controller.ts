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
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PhotoDto, PhotoListDto, PhotoUploadFieldsDto, ReorderPhotosDto } from '../catalog/dto/catalog.dto';
import { ImageUpload } from '../media/image-upload.decorator';
import { ImageFile } from '../media/image-storage.service';
import {
  AdminDestinationDto,
  AdminDestinationListQueryDto,
  CreateDestinationDto,
  DestinationPageDto,
  FeatureDestinationDto,
  PointOfInterestDto,
  PointOfInterestInputDto,
  RegionDto,
  RegionListDto,
  UpdateDestinationDto,
  UpdatePointOfInterestDto,
  UpdateRegionDto,
} from './dto/geo.dto';
import { GeoService } from './geo.service';

const uuid = () => new ParseUUIDPipe();

@ApiTags('admin-geo')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin')
export class AdminGeoController {
  constructor(private readonly geoService: GeoService) {}

  @Get('regions')
  @ZodResponse({ type: RegionListDto })
  regions() {
    return this.geoService.listRegions();
  }

  @Patch('regions/:id')
  @Audited('region.update', 'region')
  @ZodResponse({ type: RegionDto })
  updateRegion(@Param('id') code: string, @Body() body: UpdateRegionDto) {
    return this.geoService.updateRegion(code, body);
  }

  @Get('destinations')
  @ZodResponse({ type: DestinationPageDto })
  destinations(@Query() query: AdminDestinationListQueryDto) {
    return this.geoService.listAllDestinations(query);
  }

  @Post('destinations')
  @Audited('destination.create', 'destination')
  @ZodResponse({ status: HttpStatus.CREATED, type: AdminDestinationDto })
  create(@Body() body: CreateDestinationDto) {
    return this.geoService.createDestination(body);
  }

  @Get('destinations/:id')
  @ZodResponse({ type: AdminDestinationDto })
  destination(@Param('id', uuid()) id: string) {
    return this.geoService.adminDestination(id);
  }

  @Patch('destinations/:id')
  @Audited('destination.update', 'destination')
  @ZodResponse({ type: AdminDestinationDto })
  update(@Param('id', uuid()) id: string, @Body() body: UpdateDestinationDto) {
    return this.geoService.updateDestination(id, body);
  }

  @Post('destinations/:id/publish')
  @Audited('destination.publish', 'destination')
  @ZodResponse({ status: HttpStatus.OK, type: AdminDestinationDto })
  publish(@Param('id', uuid()) id: string) {
    return this.geoService.setStatus(id, 'published');
  }

  @Post('destinations/:id/unpublish')
  @Audited('destination.unpublish', 'destination')
  @ZodResponse({ status: HttpStatus.OK, type: AdminDestinationDto })
  unpublish(@Param('id', uuid()) id: string) {
    return this.geoService.setStatus(id, 'draft');
  }

  @Post('destinations/:id/feature')
  @Audited('destination.feature', 'destination')
  @ZodResponse({ status: HttpStatus.OK, type: AdminDestinationDto })
  feature(@Param('id', uuid()) id: string, @Body() body: FeatureDestinationDto) {
    return this.geoService.setFeatured(id, body.featured);
  }

  @Post('destinations/:id/photos')
  @Audited('destination.photo_add', 'destination')
  @ImageUpload()
  @ZodResponse({ status: HttpStatus.CREATED, type: PhotoDto })
  addPhoto(
    @Param('id', uuid()) id: string,
    @UploadedFile() file: ImageFile | undefined,
    @Body() body: PhotoUploadFieldsDto,
  ) {
    return this.geoService.addPhoto(id, file, body.alt);
  }

  @Patch('destinations/:id/photos/order')
  @Audited('destination.photo_reorder', 'destination')
  @ZodResponse({ type: PhotoListDto })
  reorderPhotos(@Param('id', uuid()) id: string, @Body() body: ReorderPhotosDto) {
    return this.geoService.reorderPhotos(id, body);
  }

  @Delete('destinations/:id/photos/:photoId')
  @Audited('destination.photo_remove', 'destination')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Foto removida' })
  removePhoto(@Param('id', uuid()) id: string, @Param('photoId', uuid()) photoId: string) {
    return this.geoService.removePhoto(id, photoId);
  }

  @Post('destinations/:id/points')
  @Audited('destination.point_add', 'destination')
  @ZodResponse({ status: HttpStatus.CREATED, type: PointOfInterestDto })
  addPoint(@Param('id', uuid()) id: string, @Body() body: PointOfInterestInputDto) {
    return this.geoService.addPoint(id, body);
  }

  @Patch('destinations/:id/points/:pointId')
  @Audited('destination.point_update', 'destination')
  @ZodResponse({ type: PointOfInterestDto })
  updatePoint(
    @Param('id', uuid()) id: string,
    @Param('pointId', uuid()) pointId: string,
    @Body() body: UpdatePointOfInterestDto,
  ) {
    return this.geoService.updatePoint(id, pointId, body);
  }

  @Delete('destinations/:id/points/:pointId')
  @Audited('destination.point_remove', 'destination')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Ponto de interesse removido' })
  removePoint(@Param('id', uuid()) id: string, @Param('pointId', uuid()) pointId: string) {
    return this.geoService.removePoint(id, pointId);
  }
}
