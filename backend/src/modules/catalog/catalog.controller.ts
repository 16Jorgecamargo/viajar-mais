import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { CatalogService } from './catalog.service';
import { AmenityListDto, CategoryListDto, CategoryListQueryDto } from './dto/catalog.dto';

@ApiTags('catalog')
@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  @ZodResponse({ type: CategoryListDto })
  categories(@Query() query: CategoryListQueryDto) {
    return this.catalogService.listCategories(query.scope);
  }

  @Get('amenities')
  @ZodResponse({ type: AmenityListDto })
  amenities() {
    return this.catalogService.listAmenities();
  }
}
