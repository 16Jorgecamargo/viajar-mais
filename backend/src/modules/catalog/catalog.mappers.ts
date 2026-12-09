import { Amenity as AmenityView, Category as CategoryView, CategoryRef, CategoryScope, Photo } from '@viajar/contracts';
import { Amenity } from './entities/amenity.entity';
import { Category } from './entities/category.entity';

export interface PhotoRecord {
  id: string;
  url: string;
  alt: string;
  sortOrder: number;
}

export function toCategoryView(category: Category): CategoryView {
  return {
    id: category.id,
    scope: category.scope as CategoryScope,
    slug: category.slug,
    name: category.name,
    icon: category.icon,
  };
}

export function toCategoryRef(category: Pick<Category, 'id' | 'slug' | 'name' | 'icon'>): CategoryRef {
  return { id: category.id, slug: category.slug, name: category.name, icon: category.icon ?? null };
}

export function toAmenityView(amenity: Pick<Amenity, 'id' | 'slug' | 'name' | 'icon'>): AmenityView {
  return { id: amenity.id, slug: amenity.slug, name: amenity.name, icon: amenity.icon ?? null };
}

export function toPhotoView(photo: PhotoRecord): Photo {
  return { id: photo.id, url: photo.url, alt: photo.alt, sortOrder: Number(photo.sortOrder) };
}

export function sortPhotos<T extends PhotoRecord>(photos: T[] | undefined): T[] {
  return [...(photos ?? [])].sort((first, second) => first.sortOrder - second.sortOrder || first.id.localeCompare(second.id));
}

export function sortByName<T extends { name: string }>(items: T[] | undefined): T[] {
  return [...(items ?? [])].sort((first, second) => first.name.localeCompare(second.name, 'pt-BR'));
}
