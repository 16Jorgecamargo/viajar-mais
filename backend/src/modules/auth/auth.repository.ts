import { Injectable } from '@nestjs/common';
import { RoleCode } from '@viajar/contracts';
import { DataSource, EntityManager, IsNull, MoreThan } from 'typeorm';
import { LoyaltyAccount } from '../loyalty/entities/loyalty-account.entity';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { UserProfile } from '../users/entities/user-profile.entity';
import { User } from '../users/entities/user.entity';
import { EmailVerificationCode } from './entities/email-verification-code.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { Role } from './entities/role.entity';

export interface NewUserInput {
  email: string;
  name: string;
  phone: string | null;
  passwordHash: string;
  pushTopic: string;
  marketingOptIn: boolean;
  acceptedTermsAt: Date;
  emailVerifiedAt: Date | null;
  roles: RoleCode[];
}

export interface NewRefreshTokenInput {
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  userAgent: string | null;
}

@Injectable()
export class AuthRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  emailExists(email: string): Promise<boolean> {
    return this.dataSource.getRepository(User).exists({ where: { email }, withDeleted: true });
  }

  findByEmailForLogin(email: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { email }, relations: { roles: true } });
  }

  findActiveWithRoles(id: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id }, relations: { roles: true } });
  }

  findWithProfile(id: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id }, relations: { roles: true, profile: true } });
  }

  findPartnerByUser(userId: string): Promise<PartnerProfile | null> {
    return this.dataSource.getRepository(PartnerProfile).findOne({ where: { userId } });
  }

  async createUser(input: NewUserInput, manager: EntityManager): Promise<User> {
    const roles = await manager.getRepository(Role).findBy(input.roles.map((code) => ({ code })));
    const user = await manager.getRepository(User).save(
      manager.getRepository(User).create({
        email: input.email,
        name: input.name,
        phone: input.phone,
        passwordHash: input.passwordHash,
        pushTopic: input.pushTopic,
        status: 'active',
        emailVerifiedAt: input.emailVerifiedAt,
        roles,
      }),
    );
    await manager.getRepository(UserProfile).insert({
      userId: user.id,
      marketingOptIn: input.marketingOptIn,
      acceptedTermsAt: input.acceptedTermsAt,
    });
    await manager.getRepository(LoyaltyAccount).insert({ userId: user.id });
    return user;
  }

  async touchLastLogin(userId: string): Promise<void> {
    await this.dataSource.getRepository(User).update({ id: userId }, { lastLoginAt: new Date() });
  }

  async updatePassword(userId: string, passwordHash: string, manager: EntityManager = this.dataSource.manager) {
    await manager.getRepository(User).update({ id: userId }, { passwordHash });
  }

  async createRefreshToken(input: NewRefreshTokenInput, manager: EntityManager = this.dataSource.manager) {
    const repository = manager.getRepository(RefreshToken);
    return repository.save(repository.create(input));
  }

  findRefreshToken(tokenHash: string): Promise<RefreshToken | null> {
    return this.dataSource.getRepository(RefreshToken).findOne({ where: { tokenHash } });
  }

  async revokeRefreshToken(id: string, replacedBy: string | null, manager: EntityManager = this.dataSource.manager) {
    const result = await manager
      .getRepository(RefreshToken)
      .update({ id, revokedAt: IsNull() }, { revokedAt: new Date(), replacedBy });
    return (result.affected ?? 0) > 0;
  }

  async setReplacedBy(id: string, replacedBy: string, manager: EntityManager) {
    await manager.getRepository(RefreshToken).update({ id }, { replacedBy });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.dataSource
      .getRepository(RefreshToken)
      .update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  async revokeAllForUser(userId: string, manager: EntityManager = this.dataSource.manager): Promise<void> {
    await manager.getRepository(RefreshToken).update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  async invalidateResetTokens(userId: string, manager: EntityManager = this.dataSource.manager): Promise<void> {
    await manager.getRepository(PasswordResetToken).update({ userId, usedAt: IsNull() }, { usedAt: new Date() });
  }

  async createResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.dataSource.getRepository(PasswordResetToken).insert({ userId, tokenHash, expiresAt });
  }

  findResetToken(tokenHash: string): Promise<PasswordResetToken | null> {
    return this.dataSource.getRepository(PasswordResetToken).findOne({ where: { tokenHash } });
  }

  async consumeResetToken(id: string, manager: EntityManager): Promise<boolean> {
    const result = await manager
      .getRepository(PasswordResetToken)
      .update({ id, usedAt: IsNull() }, { usedAt: new Date() });
    return (result.affected ?? 0) > 0;
  }

  async createVerificationCode(userId: string, codeHash: string, expiresAt: Date, manager: EntityManager = this.dataSource.manager) {
    const repository = manager.getRepository(EmailVerificationCode);
    await repository.update({ userId, consumedAt: IsNull() }, { consumedAt: new Date() });
    await repository.insert({ userId, codeHash, expiresAt, attempts: 0, consumedAt: null });
  }

  findPendingVerificationCode(userId: string): Promise<EmailVerificationCode | null> {
    return this.dataSource
      .getRepository(EmailVerificationCode)
      .findOne({ where: { userId, consumedAt: IsNull() }, order: { createdAt: 'DESC' } });
  }

  findLatestVerificationCode(userId: string): Promise<EmailVerificationCode | null> {
    return this.dataSource.getRepository(EmailVerificationCode).findOne({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  countVerificationCodesSince(userId: string, since: Date): Promise<number> {
    return this.dataSource.getRepository(EmailVerificationCode).count({ where: { userId, createdAt: MoreThan(since) } });
  }

  async registerVerificationAttempt(id: string, maxAttempts: number): Promise<number> {
    await this.dataSource
      .getRepository(EmailVerificationCode)
      .createQueryBuilder()
      .update()
      .set({ attempts: () => 'attempts + 1' })
      .where('id = :id AND attempts < :maxAttempts AND consumed_at IS NULL', { id, maxAttempts })
      .execute();
    const stored = await this.dataSource.getRepository(EmailVerificationCode).findOne({ where: { id } });
    return stored?.attempts ?? maxAttempts;
  }

  async consumeVerificationCode(id: string, manager: EntityManager): Promise<boolean> {
    const result = await manager
      .getRepository(EmailVerificationCode)
      .update({ id, consumedAt: IsNull() }, { consumedAt: new Date() });
    return (result.affected ?? 0) > 0;
  }

  async markEmailVerified(userId: string, manager: EntityManager): Promise<void> {
    await manager.getRepository(User).update({ id: userId, emailVerifiedAt: IsNull() }, { emailVerifiedAt: new Date() });
  }
}
