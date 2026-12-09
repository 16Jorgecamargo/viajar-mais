import { HttpStatus, Injectable } from '@nestjs/common';
import { CategoryScope, InterestsResponse, UpdateInterestsInput, UpdateProfileInput, UserProfile } from '@viajar/contracts';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { PinoLogger } from 'nestjs-pino';
import { AppConfigService } from '../../config/app-config.service';
import { DomainException } from '../../common/errors/domain.exception';
import { PasswordHasher } from '../auth/password-hasher.service';
import { generateOpaqueToken, generatePushTopic } from '../auth/token.util';
import { Category } from '../catalog/entities/category.entity';
import { User } from './entities/user.entity';
import { allowedImageTypes, detectImageType, MAX_IMAGE_BYTES } from './image-upload';
import { UsersRepository } from './users.repository';

export interface UploadedImage {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

const sessionExpired = () =>
  new DomainException('UNAUTHENTICATED', 'Entre na sua conta para continuar.', HttpStatus.UNAUTHORIZED);

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly config: AppConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(UsersService.name);
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await this.usersRepository.findWithProfile(userId);
    if (!user) throw sessionExpired();
    return this.toProfile(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    await this.usersRepository.transaction(async (manager) => {
      const userChanges: Partial<Pick<User, 'name' | 'phone'>> = {};
      if (input.name !== undefined) userChanges.name = input.name;
      if (input.phone !== undefined) userChanges.phone = input.phone;
      await this.usersRepository.updateUser(userId, userChanges, manager);
      const profileChanges: Record<string, unknown> = {};
      if (input.bio !== undefined) profileChanges.bio = input.bio;
      if (input.city !== undefined) profileChanges.city = input.city;
      if (input.birthDate !== undefined) profileChanges.birthDate = input.birthDate;
      if (input.marketingOptIn !== undefined) profileChanges.marketingOptIn = input.marketingOptIn;
      await this.usersRepository.updateProfile(userId, profileChanges, manager);
    });
    return this.getProfile(userId);
  }

  async updateAvatar(userId: string, file: UploadedImage | undefined): Promise<{ avatarUrl: string }> {
    if (!file) {
      throw new DomainException('UPLOAD_INVALID', 'Envie uma imagem no campo "file".', HttpStatus.BAD_REQUEST);
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new DomainException('UPLOAD_INVALID', 'A imagem pode ter no máximo 5 MB.', HttpStatus.BAD_REQUEST);
    }
    const detected = detectImageType(file.buffer);
    if (!detected || detected !== file.mimetype) {
      throw new DomainException('UPLOAD_INVALID', 'Envie uma imagem JPEG, PNG ou WebP válida.', HttpStatus.BAD_REQUEST);
    }
    const directory = join(this.config.uploadsPath, 'avatars');
    await mkdir(directory, { recursive: true });
    const fileName = `${randomUUID()}.${allowedImageTypes[detected]}`;
    await writeFile(join(directory, fileName), file.buffer, { flag: 'wx' });
    const previous = await this.usersRepository.findWithProfile(userId);
    const avatarUrl = `/uploads/avatars/${fileName}`;
    await this.usersRepository.updateProfile(userId, { avatarUrl });
    const previousUrl = previous?.profile?.avatarUrl;
    if (previousUrl?.startsWith('/uploads/avatars/')) {
      await unlink(join(directory, basename(previousUrl))).catch(() => undefined);
    }
    return { avatarUrl };
  }

  async getInterests(userId: string): Promise<InterestsResponse> {
    const categories = await this.usersRepository.findInterests(userId);
    return { interests: categories.map((category) => this.toInterest(category)) };
  }

  async replaceInterests(userId: string, input: UpdateInterestsInput): Promise<InterestsResponse> {
    const categoryIds = [...new Set(input.categoryIds)];
    const found = await this.usersRepository.countCategories(categoryIds);
    if (found !== categoryIds.length) {
      throw new DomainException('VALIDATION_FAILED', 'Confira os campos destacados.', HttpStatus.BAD_REQUEST, [
        { field: 'categoryIds', message: 'Algum interesse escolhido não existe mais.' },
      ]);
    }
    await this.usersRepository.transaction((manager) =>
      this.usersRepository.replaceInterests(userId, categoryIds, manager),
    );
    return this.getInterests(userId);
  }

  async exportData(userId: string) {
    const profile = await this.getProfile(userId);
    const user = await this.usersRepository.findWithProfile(userId);
    const related = await this.usersRepository.exportData(userId);
    return {
      exportedAt: new Date().toISOString(),
      notice: 'Cópia dos seus dados pessoais guardados pelo Viajar+, conforme a LGPD.',
      profile,
      roles: user?.roles.map((role) => role.code) ?? [],
      ...related,
    };
  }

  async deleteAccount(userId: string): Promise<void> {
    const user = await this.usersRepository.findWithProfile(userId);
    if (!user) throw sessionExpired();
    const passwordHash = await this.passwordHasher.hash(generateOpaqueToken());
    await this.usersRepository.transaction((manager) =>
      this.usersRepository.anonymize(
        userId,
        { email: `removido-${userId}@anon.viajar.local`, passwordHash, pushTopic: generatePushTopic() },
        manager,
      ),
    );
    const avatarUrl = user.profile?.avatarUrl;
    if (avatarUrl?.startsWith('/uploads/avatars/')) {
      await unlink(join(this.config.uploadsPath, 'avatars', basename(avatarUrl))).catch(() => undefined);
    }
    this.logger.info({ userId }, 'User account anonymized');
  }

  private toProfile(user: User): UserProfile {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.profile?.avatarUrl ?? null,
      bio: user.profile?.bio ?? null,
      city: user.profile?.city ?? null,
      birthDate: user.profile?.birthDate ?? null,
      marketingOptIn: user.profile?.marketingOptIn ?? false,
      acceptedTermsAt: user.profile?.acceptedTermsAt ? new Date(user.profile.acceptedTermsAt).toISOString() : null,
      createdAt: new Date(user.createdAt).toISOString(),
    };
  }

  private toInterest(category: Category) {
    return { id: category.id, scope: category.scope as CategoryScope, slug: category.slug, name: category.name };
  }
}
