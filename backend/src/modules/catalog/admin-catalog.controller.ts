import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Audited } from '../../common/decorators/audited.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CatalogService } from './catalog.service';
import {
  AmenityDto,
  AmenityListDto,
  CategoryDto,
  CategoryListDto,
  CategoryListQueryDto,
  CreateAmenityDto,
  CreateCategoryDto,
  UpdateAmenityDto,
  UpdateCategoryDto,
} from './dto/catalog.dto';

@ApiTags('admin-catalog')
@ApiCookieAuth('vj_access')
@Roles('admin')
@Controller('admin')
export class AdminCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  @ZodResponse({ type: CategoryListDto })
  categories(@Query() query: CategoryListQueryDto) {
    return this.catalogService.listCategories(query.scope);
  }

  @Post('categories')
  @Audited('category.create', 'category')
  @ZodResponse({ status: HttpStatus.CREATED, type: CategoryDto })
  createCategory(@Body() body: CreateCategoryDto) {
    return this.catalogService.createCategory(body);
  }

  @Patch('categories/:id')
  @Audited('category.update', 'category')
  @ZodResponse({ type: CategoryDto })
  updateCategory(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: UpdateCategoryDto) {
    return this.catalogService.updateCategory(id, body);
  }

  @Delete('categories/:id')
  @Audited('category.delete', 'category')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Categoria excluída' })
  deleteCategory(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.catalogService.deleteCategory(id);
  }

  @Get('amenities')
  @ZodResponse({ type: AmenityListDto })
  amenities() {
    return this.catalogService.listAmenities();
  }

  @Post('amenities')
  @Audited('amenity.create', 'amenity')
  @ZodResponse({ status: HttpStatus.CREATED, type: AmenityDto })
  createAmenity(@Body() body: CreateAmenityDto) {
    return this.catalogService.createAmenity(body);
  }

  @Patch('amenities/:id')
  @Audited('amenity.update', 'amenity')
  @ZodResponse({ type: AmenityDto })
  updateAmenity(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: UpdateAmenityDto) {
    return this.catalogService.updateAmenity(id, body);
  }

  @Delete('amenities/:id')
  @Audited('amenity.delete', 'amenity')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Comodidade excluída' })
  deleteAmenity(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.catalogService.deleteAmenity(id);
  }
}
