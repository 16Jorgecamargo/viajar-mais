import { JwtService } from '@nestjs/jwt';
import { PinoLogger } from 'nestjs-pino';
import { EntityManager } from 'typeorm';
import { AppConfigService } from '../../config/app-config.service';
import { DomainException } from '../../common/errors/domain.exception';
import { MailService } from '../notifications/channels/mail.service';
import { User } from '../users/entities/user.entity';
import { AuthRepository, NewRefreshTokenInput } from './auth.repository';
import { AuthService } from './auth.service';
import { RefreshToken } from './entities/refresh-token.entity';
import { PasswordHasher } from './password-hasher.service';
import { hashToken } from './token.util';

const configValues = {
  BCRYPT_ROUNDS: 4,
  REFRESH_TTL_DAYS: 7,
  JWT_ACCESS_TTL_SECONDS: 900,
  APP_URL: 'http://localhost:3000',
  MAIL_ENABLED: true,
  EMAIL_VERIFICATION_REQUIRED: true,
  JWT_ACCESS_SECRET: 'unit-secret-that-is-long-enough-for-hmac-1234',
} as const;

const overrides: Partial<Record<string, unknown>> = {};
const config = {
  get: (key: keyof typeof configValues) => (key in overrides ? overrides[key] : configValues[key]),
} as unknown as AppConfigService;

class InMemoryAuthRepository {
  readonly tokens: RefreshToken[] = [];
  readonly users = new Map<string, User>();
  private sequence = 0;

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return work({} as EntityManager);
  }

  async findActiveWithRoles(id: string) {
    return this.users.get(id) ?? null;
  }

  async findWithProfile(id: string) {
    return this.users.get(id) ?? null;
  }

  async findPartnerByUser() {
    return null;
  }

  async createRefreshToken(input: NewRefreshTokenInput) {
    this.sequence += 1;
    const token = Object.assign(new RefreshToken(), {
      ...input,
      id: `token-${this.sequence}`,
      revokedAt: null,
      replacedBy: null,
    });
    this.tokens.push(token);
    return token;
  }

  async findRefreshToken(tokenHash: string) {
    return this.tokens.find((token) => token.tokenHash === tokenHash) ?? null;
  }

  async revokeRefreshToken(id: string, replacedBy: string | null) {
    const token = this.tokens.find((item) => item.id === id);
    if (!token || token.revokedAt) return false;
    token.revokedAt = new Date();
    token.replacedBy = replacedBy;
    return true;
  }

  async setReplacedBy(id: string, replacedBy: string) {
    const token = this.tokens.find((item) => item.id === id);
    if (token) token.replacedBy = replacedBy;
  }

  async revokeFamily(familyId: string) {
    for (const token of this.tokens) {
      if (token.familyId === familyId && !token.revokedAt) token.revokedAt = new Date();
    }
  }

  async touchLastLogin() {
    return undefined;
  }
}

function buildUser(passwordHash: string): User {
  return Object.assign(new User(), {
    id: '7f1f0d5e-3a52-4a8e-9d6f-1f2a3b4c5d6e',
    email: 'marina@example.com',
    name: 'Marina',
    passwordHash,
    status: 'active',
    pushTopic: 'vj-test',
    emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
    roles: [{ code: 'tourist' }],
    profile: { avatarUrl: null },
  });
}

describe('AuthService', () => {
  let repository: InMemoryAuthRepository;
  let hasher: PasswordHasher;
  let service: AuthService;

  beforeEach(async () => {
    repository = new InMemoryAuthRepository();
    hasher = new PasswordHasher(config);
    const logger = { setContext: jest.fn(), warn: jest.fn(), info: jest.fn() } as unknown as PinoLogger;
    const mail = { sendInBackground: jest.fn() } as unknown as MailService;
    service = new AuthService(
      repository as unknown as AuthRepository,
      hasher,
      new JwtService({ secret: 'unit-test-secret-with-at-least-32-characters', signOptions: { expiresIn: 900 } }),
      config,
      mail,
      logger,
    );
    const user = buildUser(await hasher.hash('Viajar@2026'));
    repository.users.set(user.id, user);
  });

  describe('password hashing', () => {
    it('never stores the plain password and verifies only the right one', async () => {
      const hash = await hasher.hash('Segredo123');
      expect(hash).not.toContain('Segredo123');
      expect(hash.startsWith('$2b$04$')).toBe(true);
      await expect(hasher.verify('Segredo123', hash)).resolves.toBe(true);
      await expect(hasher.verify('segredo123', hash)).resolves.toBe(false);
    });

    it('produces different hashes for the same password', async () => {
      const [first, second] = await Promise.all([hasher.hash('Segredo123'), hasher.hash('Segredo123')]);
      expect(first).not.toEqual(second);
    });
  });

  describe('refresh token rotation', () => {
    async function login() {
      const [user] = [...repository.users.values()];
      repository.users.set(user.id, user);
      const findByEmail = jest.fn().mockResolvedValue(user);
      Object.assign(repository, { findByEmailForLogin: findByEmail });
      return service.login({ email: user.email, password: 'Viajar@2026' }, 'jest');
    }

    it('stores only the hash of the refresh token', async () => {
      const session = await login();
      expect(repository.tokens).toHaveLength(1);
      expect(repository.tokens[0].tokenHash).toBe(hashToken(session.refreshToken));
      expect(repository.tokens[0].tokenHash).not.toBe(session.refreshToken);
    });

    it('rotates the refresh token, revoking the old one and keeping the family', async () => {
      const first = await login();
      const second = await service.refresh(first.refreshToken, 'jest');
      expect(second.refreshToken).not.toBe(first.refreshToken);
      const [oldToken, newToken] = repository.tokens;
      expect(oldToken.revokedAt).toBeInstanceOf(Date);
      expect(oldToken.replacedBy).toBe(newToken.id);
      expect(newToken.familyId).toBe(oldToken.familyId);
      expect(newToken.revokedAt).toBeNull();
      expect(second.user.roles).toEqual(['tourist']);
    });

    it('detects reuse of a rotated token and revokes the whole family', async () => {
      const first = await login();
      const second = await service.refresh(first.refreshToken, 'jest');
      await expect(service.refresh(first.refreshToken, 'jest')).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
      expect(repository.tokens.every((token) => token.revokedAt !== null)).toBe(true);
      await expect(service.refresh(second.refreshToken, 'jest')).rejects.toBeInstanceOf(DomainException);
    });

    it('rejects unknown and missing refresh tokens', async () => {
      await expect(service.refresh(undefined, 'jest')).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
      await expect(service.refresh('desconhecido', 'jest')).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
    });

    it('rejects an expired refresh token', async () => {
      const first = await login();
      repository.tokens[0].expiresAt = new Date(Date.now() - 1000);
      await expect(service.refresh(first.refreshToken, 'jest')).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
    });
  });

  it('rejects a wrong password with INVALID_CREDENTIALS', async () => {
    const [user] = [...repository.users.values()];
    Object.assign(repository, { findByEmailForLogin: jest.fn().mockResolvedValue(user) });
    await expect(service.login({ email: user.email, password: 'Errada123' }, null)).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('answers forgot-password the same way for unknown e-mails', async () => {
    Object.assign(repository, { findByEmailForLogin: jest.fn().mockResolvedValue(null) });
    const answer = await service.forgotPassword({ email: 'ninguem@example.com' });
    expect(answer.message).toContain('Se o e-mail estiver cadastrado');
  });

  it('refuses password recovery with 503 when e-mail is switched off', async () => {
    overrides.MAIL_ENABLED = false;
    try {
      await expect(service.forgotPassword({ email: 'ninguem@example.com' })).rejects.toMatchObject({ code: 'MAIL_DISABLED', status: 503 });
    } finally {
      delete overrides.MAIL_ENABLED;
    }
  });
});
