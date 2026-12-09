import { Injectable } from '@nestjs/common';
import { CategoryScope } from '@viajar/contracts';
import { DataSource, In } from 'typeorm';
import { Experience } from '../experiences/entities/experience.entity';
import { Destination } from '../geo/entities/destination.entity';
import { Accommodation } from '../lodging/entities/accommodation.entity';
import { Amenity } from './entities/amenity.entity';
import { Category } from './entities/category.entity';

@Injectable()
export class CatalogRepository {
  constructor(private readonly dataSource: DataSource) {}

  listCategories(scope?: CategoryScope): Promise<Category[]> {
    return this.dataSource.getRepository(Category).find({
      where: scope ? { scope } : {},
      order: { scope: 'ASC', name: 'ASC' },
    });
  }

  findCategory(id: string): Promise<Category | null> {
    return this.dataSource.getRepository(Category).findOne({ where: { id } });
  }

  categorySlugTaken(scope: string, slug: string, exceptId?: string): Promise<boolean> {
    return this.dataSource
      .getRepository(Category)
      .createQueryBuilder('category')
      .where('category.scope = :scope AND category.slug = :slug', { scope, slug })
      .andWhere(exceptId ? 'category.id <> :exceptId' : '1 = 1', { exceptId })
      .getExists();
  }

  saveCategory(category: Partial<Category>): Promise<Category> {
    const repository = this.dataSource.getRepository(Category);
    return repository.save(repository.create(category));
  }

  async categoryInUse(id: string): Promise<boolean> {
    const [accommodations, experiences] = await Promise.all([
      this.dataSource.getRepository(Accommodation).count({ where: { categoryId: id }, withDeleted: true }),
      this.dataSource.getRepository(Experience).count({ where: { categoryId: id }, withDeleted: true }),
    ]);
    return accommodations + experiences > 0;
  }

  async deleteCategory(id: string): Promise<void> {
    await this.dataSource.getRepository(Destination).update({ categoryId: id }, { categoryId: null });
    await this.dataSource.getRepository(Category).delete({ id });
  }

  listAmenities(): Promise<Amenity[]> {
    return this.dataSource.getRepository(Amenity).find({ order: { name: 'ASC' } });
  }

  findAmenity(id: string): Promise<Amenity | null> {
    return this.dataSource.getRepository(Amenity).findOne({ where: { id } });
  }

  findAmenitiesByIds(ids: string[]): Promise<Amenity[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.dataSource.getRepository(Amenity).find({ where: { id: In(ids) } });
  }

  amenitySlugTaken(slug: string, exceptId?: string): Promise<boolean> {
    return this.dataSource
      .getRepository(Amenity)
      .createQueryBuilder('amenity')
      .where('amenity.slug = :slug', { slug })
      .andWhere(exceptId ? 'amenity.id <> :exceptId' : '1 = 1', { exceptId })
      .getExists();
  }

  saveAmenity(amenity: Partial<Amenity>): Promise<Amenity> {
    const repository = this.dataSource.getRepository(Amenity);
    return repository.save(repository.create(amenity));
  }

  async deleteAmenity(id: string): Promise<void> {
    await this.dataSource.getRepository(Amenity).delete({ id });
  }
}
