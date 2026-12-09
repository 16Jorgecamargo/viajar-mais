import { Injectable } from '@nestjs/common';
import { FavoriteTarget } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { Favorite } from './entities/favorite.entity';

@Injectable()
export class FavoritesRepository {
  constructor(private readonly dataSource: DataSource) {}

  private get repository() {
    return this.dataSource.getRepository(Favorite);
  }

  findOne(userId: string, target: FavoriteTarget, targetId: string): Promise<Favorite | null> {
    return this.repository.findOne({
      where: target === 'accommodation' ? { userId, accommodationId: targetId } : { userId, experienceId: targetId },
    });
  }

  async insert(userId: string, target: FavoriteTarget, targetId: string): Promise<void> {
    await this.repository
      .createQueryBuilder()
      .insert()
      .into(Favorite)
      .values({
        userId,
        accommodationId: target === 'accommodation' ? targetId : null,
        experienceId: target === 'experience' ? targetId : null,
      })
      .orIgnore()
      .execute();
  }

  async remove(userId: string, target: FavoriteTarget, targetId: string): Promise<number> {
    const result = await this.repository.delete(
      target === 'accommodation' ? { userId, accommodationId: targetId } : { userId, experienceId: targetId },
    );
    return result.affected ?? 0;
  }

  async list(userId: string, target: FavoriteTarget | undefined, page: number, pageSize: number): Promise<[Favorite[], number]> {
    const query = this.repository
      .createQueryBuilder('favorite')
      .where('favorite.userId = :userId', { userId })
      .orderBy('favorite.createdAt', 'DESC')
      .addOrderBy('favorite.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    if (target === 'accommodation') query.andWhere('favorite.accommodationId IS NOT NULL');
    if (target === 'experience') query.andWhere('favorite.experienceId IS NOT NULL');
    return query.getManyAndCount();
  }

  listAll(userId: string): Promise<Favorite[]> {
    return this.repository.find({ where: { userId } });
  }

  async publishedListingExists(target: FavoriteTarget, id: string): Promise<boolean> {
    const table = target === 'accommodation' ? 'accommodation' : 'experience';
    const rows: unknown[] = await this.dataSource.query(
      `SELECT 1 FROM "${table}" WHERE "id" = ? AND "status" = 'published' AND "deleted_at" IS NULL LIMIT 1`,
      [id],
    );
    return rows.length > 0;
  }
}
