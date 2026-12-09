import { Injectable } from '@nestjs/common';
import { Paginated } from '@viajar/contracts';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { User } from '../users/entities/user.entity';
import { Notification } from './entities/notification.entity';

export interface NewNotification {
  userId: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
}

@Injectable()
export class NotificationsRepository {
  constructor(private readonly dataSource: DataSource) {}

  private repo(manager: EntityManager = this.dataSource.manager) {
    return manager.getRepository(Notification);
  }

  async create(input: NewNotification, manager?: EntityManager): Promise<Notification> {
    const repository = this.repo(manager);
    return repository.save(repository.create(input));
  }

  findRecipient(userId: string): Promise<Pick<User, 'id' | 'email' | 'pushTopic' | 'name'> | null> {
    return this.dataSource.getRepository(User).findOne({
      where: { id: userId },
      select: { id: true, email: true, pushTopic: true, name: true },
    });
  }

  findAdminIds(): Promise<string[]> {
    return this.dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .innerJoin('user.roles', 'role', 'role.code = :code', { code: 'admin' })
      .select('user.id', 'id')
      .getRawMany<{ id: string }>()
      .then((rows) => rows.map((row) => row.id));
  }

  list(userId: string, unreadOnly: boolean, page: number, pageSize: number): Promise<Paginated<Notification>> {
    const query = this.repo()
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId })
      .orderBy('notification.createdAt', 'DESC')
      .addOrderBy('notification.rowid', 'DESC')
      .addOrderBy('notification.id', 'DESC');
    if (unreadOnly) query.andWhere('notification.readAt IS NULL');
    return paginate(query, page, pageSize);
  }

  countUnread(userId: string): Promise<number> {
    return this.repo().count({ where: { userId, readAt: IsNull() } });
  }

  findOwned(id: string, userId: string): Promise<Notification | null> {
    return this.repo().findOne({ where: { id, userId } });
  }

  async markRead(notification: Notification): Promise<Notification> {
    notification.readAt ??= new Date();
    return this.repo().save(notification);
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await this.repo().update({ userId, readAt: IsNull() }, { readAt: new Date() });
    return result.affected ?? 0;
  }
}
