import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { Category } from '../catalog/entities/category.entity';
import { Favorite } from '../favorites/entities/favorite.entity';
import { TravelItinerary } from '../itineraries/entities/travel-itinerary.entity';
import { LoyaltyAccount } from '../loyalty/entities/loyalty-account.entity';
import { LoyaltyTransaction } from '../loyalty/entities/loyalty-transaction.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { PaymentTransaction } from '../payments/entities/payment-transaction.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { Review } from '../reviews/entities/review.entity';
import { UserInterest } from './entities/user-interest.entity';
import { UserProfile } from './entities/user-profile.entity';
import { User } from './entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  findWithProfile(userId: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id: userId }, relations: { profile: true, roles: true } });
  }

  async updateUser(userId: string, changes: Partial<Pick<User, 'name' | 'phone'>>, manager: EntityManager) {
    if (Object.keys(changes).length > 0) await manager.getRepository(User).update({ id: userId }, changes);
  }

  async updateProfile(
    userId: string,
    changes: Partial<Pick<UserProfile, 'bio' | 'city' | 'birthDate' | 'marketingOptIn' | 'avatarUrl'>>,
    manager: EntityManager = this.dataSource.manager,
  ) {
    const repository = manager.getRepository(UserProfile);
    const exists = await repository.exists({ where: { userId } });
    if (!exists) {
      await repository.insert({ userId, ...changes });
      return;
    }
    if (Object.keys(changes).length > 0) await repository.update({ userId }, changes);
  }

  findInterests(userId: string): Promise<Category[]> {
    return this.dataSource
      .getRepository(Category)
      .createQueryBuilder('category')
      .innerJoin(UserInterest, 'interest', 'interest.category_id = category.id')
      .where('interest.user_id = :userId', { userId })
      .orderBy('category.scope', 'ASC')
      .addOrderBy('category.name', 'ASC')
      .getMany();
  }

  countCategories(ids: string[]): Promise<number> {
    if (ids.length === 0) return Promise.resolve(0);
    return this.dataSource.getRepository(Category).count({ where: { id: In(ids) } });
  }

  async replaceInterests(userId: string, categoryIds: string[], manager: EntityManager) {
    const repository = manager.getRepository(UserInterest);
    await repository.delete({ userId });
    if (categoryIds.length > 0) {
      await repository.insert(categoryIds.map((categoryId) => ({ userId, categoryId })));
    }
  }

  async exportData(userId: string) {
    const manager = this.dataSource.manager;
    const [partner, interests, notifications, reservations, reviews, favorites, itineraries, loyaltyAccount] =
      await Promise.all([
        manager.getRepository(PartnerProfile).findOne({ where: { userId } }),
        this.findInterests(userId),
        manager.getRepository(Notification).find({ where: { userId }, order: { createdAt: 'DESC', id: 'DESC' } }),
        manager.getRepository(Reservation).find({ where: { userId }, relations: { items: true }, order: { createdAt: 'DESC', id: 'DESC' } }),
        manager.getRepository(Review).find({ where: { userId }, order: { createdAt: 'DESC', id: 'DESC' } }),
        manager.getRepository(Favorite).find({ where: { userId } }),
        manager.getRepository(TravelItinerary).find({ where: { userId }, relations: { days: { items: true } } }),
        manager.getRepository(LoyaltyAccount).findOne({ where: { userId } }),
      ]);
    const payments = reservations.length
      ? await manager.getRepository(PaymentTransaction).find({ where: { reservationId: In(reservations.map((r) => r.id)) } })
      : [];
    const loyaltyTransactions = loyaltyAccount
      ? await manager.getRepository(LoyaltyTransaction).find({ where: { accountId: userId }, order: { createdAt: 'DESC', id: 'DESC' } })
      : [];
    return { partner, interests, notifications, reservations, payments, reviews, favorites, itineraries, loyaltyAccount, loyaltyTransactions };
  }

  async anonymize(userId: string, replacement: { email: string; passwordHash: string; pushTopic: string }, manager: EntityManager) {
    await manager.getRepository(User).update(
      { id: userId },
      {
        email: replacement.email,
        passwordHash: replacement.passwordHash,
        pushTopic: replacement.pushTopic,
        name: 'Usuário removido',
        phone: null,
        status: 'suspended',
      },
    );
    await manager
      .getRepository(UserProfile)
      .update({ userId }, { avatarUrl: null, bio: null, city: null, birthDate: null, marketingOptIn: false });
    await manager.getRepository(UserInterest).delete({ userId });
    await manager.getRepository(Favorite).delete({ userId });
    await manager.getRepository(RefreshToken).update({ userId }, { revokedAt: new Date() });
    await manager.getRepository(User).softDelete({ id: userId });
  }
}
