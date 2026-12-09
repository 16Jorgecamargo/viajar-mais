import { DeepPartial, EntityManager, EntityTarget, FindOptionsWhere, ObjectLiteral } from 'typeorm';

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function upsertBy<T extends ObjectLiteral>(
  manager: EntityManager,
  target: EntityTarget<T>,
  where: FindOptionsWhere<T>,
  values: DeepPartial<T>,
): Promise<T> {
  const repository = manager.getRepository(target);
  const existing = await repository.findOne({ where, withDeleted: true });
  if (existing) {
    repository.merge(existing, values);
    return repository.save(existing);
  }
  return repository.save(repository.create({ ...where, ...values } as DeepPartial<T>));
}

export async function insertIgnoringConflicts<T extends ObjectLiteral>(
  manager: EntityManager,
  target: EntityTarget<T>,
  rows: DeepPartial<T>[],
  chunkSize = 300,
): Promise<void> {
  for (let start = 0; start < rows.length; start += chunkSize) {
    await manager
      .createQueryBuilder()
      .insert()
      .into(target)
      .values(rows.slice(start, start + chunkSize) as never)
      .orIgnore()
      .execute();
  }
}

export function saoPauloDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function saoPauloInstant(isoDate: string, time: string): Date {
  return new Date(`${isoDate}T${time}:00-03:00`);
}

export function reais(value: number): number {
  return Math.round(value * 100);
}
