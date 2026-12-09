import { Paginated } from '@viajar/contracts';
import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

export async function paginate<T extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<T>,
  page: number,
  pageSize: number,
): Promise<Paginated<T>> {
  const [data, total] = await queryBuilder
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();
  return { data, meta: buildPaginationMeta(page, pageSize, total) };
}

export function buildPaginationMeta(page: number, pageSize: number, total: number) {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function mapPage<T, R>(page: Paginated<T>, mapper: (item: T) => R): Paginated<R> {
  return { data: page.data.map(mapper), meta: page.meta };
}
