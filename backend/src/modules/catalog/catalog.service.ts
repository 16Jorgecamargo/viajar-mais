import { HttpStatus, Injectable } from '@nestjs/common';
import {
  Amenity as AmenityView,
  AmenityList,
  Category as CategoryView,
  CategoryList,
  CategoryScope,
  CreateAmenityInput,
  CreateCategoryInput,
  UpdateAmenityInput,
  UpdateCategoryInput,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { toAmenityView, toCategoryView } from './catalog.mappers';
import { CatalogRepository } from './catalog.repository';
import { Amenity } from './entities/amenity.entity';
import { Category } from './entities/category.entity';

const scopeLabels: Record<CategoryScope, string> = {
  destination: 'destinos',
  accommodation: 'hospedagens',
  experience: 'experiências',
};

@Injectable()
export class CatalogService {
  constructor(private readonly catalogRepository: CatalogRepository) {}

  async listCategories(scope?: CategoryScope): Promise<CategoryList> {
    const categories = await this.catalogRepository.listCategories(scope);
    return { data: categories.map(toCategoryView) };
  }

  async listAmenities(): Promise<AmenityList> {
    const amenities = await this.catalogRepository.listAmenities();
    return { data: amenities.map(toAmenityView) };
  }

  async requireCategory(id: string, scope: CategoryScope): Promise<Category> {
    const category = await this.catalogRepository.findCategory(id);
    if (!category || category.scope !== scope) {
      throw new DomainException(
        'VALIDATION_FAILED',
        `Escolha uma categoria válida para ${scopeLabels[scope]}.`,
        HttpStatus.BAD_REQUEST,
        [{ field: 'categoryId', message: 'Categoria inválida' }],
      );
    }
    return category;
  }

  async requireAmenities(ids: string[]): Promise<Amenity[]> {
    const unique = [...new Set(ids)];
    const amenities = await this.catalogRepository.findAmenitiesByIds(unique);
    if (amenities.length !== unique.length) {
      throw new DomainException('VALIDATION_FAILED', 'Uma ou mais comodidades não existem.', HttpStatus.BAD_REQUEST, [
        { field: 'amenityIds', message: 'Comodidade inválida' },
      ]);
    }
    return amenities;
  }

  async createCategory(input: CreateCategoryInput): Promise<CategoryView> {
    if (await this.catalogRepository.categorySlugTaken(input.scope, input.slug)) {
      throw this.slugConflict();
    }
    const saved = await this.catalogRepository.saveCategory({
      scope: input.scope,
      slug: input.slug,
      name: input.name,
      icon: input.icon ?? null,
    });
    return toCategoryView(saved);
  }

  async updateCategory(id: string, input: UpdateCategoryInput): Promise<CategoryView> {
    const category = await this.catalogRepository.findCategory(id);
    if (!category) throw notFound('Categoria não encontrada.');
    if (input.slug && (await this.catalogRepository.categorySlugTaken(category.scope, input.slug, id))) {
      throw this.slugConflict();
    }
    if (input.slug !== undefined) category.slug = input.slug;
    if (input.name !== undefined) category.name = input.name;
    if (input.icon !== undefined) category.icon = input.icon;
    return toCategoryView(await this.catalogRepository.saveCategory(category));
  }

  async deleteCategory(id: string): Promise<void> {
    const category = await this.catalogRepository.findCategory(id);
    if (!category) throw notFound('Categoria não encontrada.');
    if (await this.catalogRepository.categoryInUse(id)) {
      throw new DomainException(
        'CONFLICT',
        'Esta categoria está em uso por anúncios. Mova os anúncios para outra categoria antes de excluir.',
        HttpStatus.CONFLICT,
      );
    }
    await this.catalogRepository.deleteCategory(id);
  }

  async createAmenity(input: CreateAmenityInput): Promise<AmenityView> {
    if (await this.catalogRepository.amenitySlugTaken(input.slug)) throw this.slugConflict();
    const saved = await this.catalogRepository.saveAmenity({ slug: input.slug, name: input.name, icon: input.icon ?? null });
    return toAmenityView(saved);
  }

  async updateAmenity(id: string, input: UpdateAmenityInput): Promise<AmenityView> {
    const amenity = await this.catalogRepository.findAmenity(id);
    if (!amenity) throw notFound('Comodidade não encontrada.');
    if (input.slug && (await this.catalogRepository.amenitySlugTaken(input.slug, id))) throw this.slugConflict();
    if (input.slug !== undefined) amenity.slug = input.slug;
    if (input.name !== undefined) amenity.name = input.name;
    if (input.icon !== undefined) amenity.icon = input.icon;
    return toAmenityView(await this.catalogRepository.saveAmenity(amenity));
  }

  async deleteAmenity(id: string): Promise<void> {
    const amenity = await this.catalogRepository.findAmenity(id);
    if (!amenity) throw notFound('Comodidade não encontrada.');
    await this.catalogRepository.deleteAmenity(id);
  }

  private slugConflict() {
    return new DomainException('CONFLICT', 'Já existe um item com este identificador (slug).', HttpStatus.CONFLICT);
  }
}
