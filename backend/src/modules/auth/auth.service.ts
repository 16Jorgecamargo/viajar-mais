import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterResult,
  ResendVerificationInput,
  VerifyEmailInput,
  PartnerKind,
  PartnerStatus,
  RegisterInput,
  ResetPasswordInput,
  RoleCode,
  SessionUser,
} from '@viajar/contracts';
import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { PinoLogger } from 'nestjs-pino';
import { AppConfigService } from '../../config/app-config.service';
import { DomainException } from '../../common/errors/domain.exception';
import { MailService } from '../notifications/channels/mail.service';
import { User } from '../users/entities/user.entity';
import { AuthRepository } from './auth.repository';
import { PasswordHasher } from './password-hasher.service';
import { generateOpaqueToken, generatePushTopic, hashToken } from './token.util';

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}

export interface AccessTokenPayload {
  sub: string;
  roles: RoleCode[];
}

export const FORGOT_PASSWORD_MESSAGE =
  'Se o e-mail estiver cadastrado, você vai receber em alguns minutos um link para criar uma nova senha.';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
export const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000;
export const VERIFICATION_MAX_ATTEMPTS = 5;
export const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;
export const VERIFICATION_MAX_PER_HOUR = 5;

export const RESEND_VERIFICATION_MESSAGE =
  'Se houver um cadastro aguardando confirmação com este e-mail, enviamos um novo código. Você pode pedir outro a cada 60 segundos.';

export interface RegisterOutcome {
  session: IssuedSession | null;
  result: RegisterResult;
}

const invalidSession = () =>
  new DomainException('INVALID_TOKEN', 'Sua sessão expirou. Entre novamente.', HttpStatus.UNAUTHORIZED);

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService,
    private readonly mailService: MailService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(AuthService.name);
  }

  async register(input: RegisterInput, userAgent: string | null): Promise<RegisterOutcome> {
    if (await this.authRepository.emailExists(input.email)) {
      throw new DomainException('EMAIL_IN_USE', 'Este e-mail já tem cadastro. Entre ou recupere a senha.', HttpStatus.CONFLICT, [
        { field: 'email', message: 'Este e-mail já tem cadastro.' },
      ]);
    }
    const verificationRequired = this.verificationRequired();
    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.authRepository.transaction((manager) =>
      this.authRepository.createUser(
        {
          email: input.email,
          name: input.name,
          phone: input.phone,
          passwordHash,
          pushTopic: generatePushTopic(),
          marketingOptIn: input.marketingOptIn,
          acceptedTermsAt: new Date(),
          emailVerifiedAt: verificationRequired ? null : new Date(),
          roles: ['tourist'],
        },
        manager,
      ),
    );
    if (verificationRequired) {
      await this.sendVerificationCode(user);
      return { session: null, result: { verificationRequired: true, email: user.email, user: null } };
    }
    const session = await this.issueSession(user.id, userAgent, randomUUID());
    return { session, result: { verificationRequired: false, email: user.email, user: session.user } };
  }

  async verifyEmail(input: VerifyEmailInput, userAgent: string | null): Promise<IssuedSession> {
    const user = await this.authRepository.findByEmailForLogin(input.email);
    const expired = new DomainException('INVALID_TOKEN', 'Este código expirou. Peça um novo.', HttpStatus.BAD_REQUEST);
    if (!user) throw expired;
    if (user.emailVerifiedAt) {
      throw new DomainException('CONFLICT', 'Este e-mail já foi confirmado. Entre com sua senha.', HttpStatus.CONFLICT);
    }
    const pending = await this.authRepository.findPendingVerificationCode(user.id);
    if (!pending || new Date(pending.expiresAt).getTime() <= Date.now()) throw expired;
    if (pending.attempts >= VERIFICATION_MAX_ATTEMPTS) {
      throw new DomainException('INVALID_TOKEN', 'Muitas tentativas erradas. Peça um novo código.', HttpStatus.BAD_REQUEST);
    }
    if (!this.codeMatches(pending.codeHash, user.id, input.code)) {
      const attempts = await this.authRepository.registerVerificationAttempt(pending.id, VERIFICATION_MAX_ATTEMPTS);
      const remaining = Math.max(0, VERIFICATION_MAX_ATTEMPTS - attempts);
      const message =
        remaining > 0
          ? `Código incorreto. ${remaining === 1 ? 'Resta 1 tentativa' : `Restam ${remaining} tentativas`}.`
          : 'Código incorreto. Peça um novo código.';
      throw new DomainException('INVALID_TOKEN', message, HttpStatus.BAD_REQUEST, [{ field: 'code', message }]);
    }
    this.assertActive(user);
    await this.authRepository.transaction(async (manager) => {
      if (!(await this.authRepository.consumeVerificationCode(pending.id, manager))) throw expired;
      await this.authRepository.markEmailVerified(user.id, manager);
    });
    await this.authRepository.touchLastLogin(user.id);
    return this.issueSession(user.id, userAgent, randomUUID());
  }

  async resendVerification(input: ResendVerificationInput): Promise<{ message: string }> {
    const user = await this.authRepository.findByEmailForLogin(input.email);
    if (!user || user.emailVerifiedAt || user.status !== 'active' || !this.verificationRequired()) {
      return { message: RESEND_VERIFICATION_MESSAGE };
    }
    const latest = await this.authRepository.findLatestVerificationCode(user.id);
    const now = Date.now();
    if (latest && now - new Date(latest.createdAt).getTime() < VERIFICATION_RESEND_COOLDOWN_MS) {
      return { message: RESEND_VERIFICATION_MESSAGE };
    }
    const lastHour = await this.authRepository.countVerificationCodesSince(user.id, new Date(now - 60 * 60 * 1000));
    if (lastHour >= VERIFICATION_MAX_PER_HOUR) return { message: RESEND_VERIFICATION_MESSAGE };
    await this.sendVerificationCode(user);
    return { message: RESEND_VERIFICATION_MESSAGE };
  }

  async login(input: LoginInput, userAgent: string | null): Promise<IssuedSession> {
    const user = await this.authRepository.findByEmailForLogin(input.email);
    if (!user) {
      await this.passwordHasher.burn(input.password);
      throw this.invalidCredentials();
    }
    const valid = await this.passwordHasher.verify(input.password, user.passwordHash);
    if (!valid) throw this.invalidCredentials();
    this.assertActive(user);
    if (!user.emailVerifiedAt && this.verificationRequired()) {
      throw new DomainException(
        'EMAIL_NOT_VERIFIED',
        'Confirme seu e-mail para entrar. Enviamos um código de 6 números no cadastro.',
        HttpStatus.FORBIDDEN,
      );
    }
    await this.authRepository.touchLastLogin(user.id);
    return this.issueSession(user.id, userAgent, randomUUID());
  }

  async refresh(rawToken: string | undefined, userAgent: string | null): Promise<IssuedSession> {
    if (!rawToken) throw invalidSession();
    const stored = await this.authRepository.findRefreshToken(hashToken(rawToken));
    if (!stored) throw invalidSession();
    if (stored.revokedAt) {
      await this.authRepository.revokeFamily(stored.familyId);
      this.logger.warn({ userId: stored.userId, familyId: stored.familyId }, 'Refresh token reuse detected');
      throw invalidSession();
    }
    if (new Date(stored.expiresAt).getTime() <= Date.now()) {
      await this.authRepository.revokeRefreshToken(stored.id, null);
      throw invalidSession();
    }
    const user = await this.authRepository.findActiveWithRoles(stored.userId);
    if (!user) throw invalidSession();
    this.assertActive(user);
    return this.authRepository.transaction(async (manager) => {
      const revoked = await this.authRepository.revokeRefreshToken(stored.id, null, manager);
      if (!revoked) {
        await this.authRepository.revokeFamily(stored.familyId);
        throw invalidSession();
      }
      const session = await this.createSessionTokens(user.id, userAgent, stored.familyId, manager);
      await this.authRepository.setReplacedBy(stored.id, session.refreshTokenId, manager);
      return { accessToken: session.accessToken, refreshToken: session.refreshToken, user: await this.sessionUser(user.id) };
    });
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const stored = await this.authRepository.findRefreshToken(hashToken(rawToken));
    if (stored) await this.authRepository.revokeRefreshToken(stored.id, null);
  }

  async forgotPassword(input: ForgotPasswordInput): Promise<{ message: string }> {
    if (!this.config.get('MAIL_ENABLED')) {
      throw new DomainException(
        'MAIL_DISABLED',
        'O envio de e-mails está desligado nesta instalação, por isso não é possível recuperar a senha por aqui.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    const user = await this.authRepository.findByEmailForLogin(input.email);
    if (user && user.status === 'active') {
      const rawToken = generateOpaqueToken();
      await this.authRepository.invalidateResetTokens(user.id);
      await this.authRepository.createResetToken(user.id, hashToken(rawToken), new Date(Date.now() + RESET_TOKEN_TTL_MS));
      const link = `${this.config.get('APP_URL')}/redefinir-senha?token=${rawToken}`;
      this.mailService.sendInBackground({
        to: user.email,
        subject: 'Viajar+ | Crie uma nova senha',
        text: `Olá, ${user.name}!\n\nRecebemos um pedido para trocar a senha da sua conta no Viajar+.\nUse o link abaixo em até 30 minutos:\n\n${link}\n\nSe não foi você, ignore este e-mail. Sua senha continua a mesma.\n\nEquipe Viajar+`,
        html: `<p>Olá, ${this.escapeHtml(user.name)}!</p><p>Recebemos um pedido para trocar a senha da sua conta no Viajar+.</p><p><a href="${link}">Criar nova senha</a> (válido por 30 minutos)</p><p>Se não foi você, ignore este e-mail. Sua senha continua a mesma.</p><p>Equipe Viajar+</p>`,
      });
    }
    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  async resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
    const stored = await this.authRepository.findResetToken(hashToken(input.token));
    const invalid = new DomainException(
      'INVALID_TOKEN',
      'Este link de redefinição é inválido ou expirou. Peça um novo.',
      HttpStatus.BAD_REQUEST,
    );
    if (!stored || stored.usedAt || new Date(stored.expiresAt).getTime() <= Date.now()) throw invalid;
    const passwordHash = await this.passwordHasher.hash(input.password);
    await this.authRepository.transaction(async (manager) => {
      const consumed = await this.authRepository.consumeResetToken(stored.id, manager);
      if (!consumed) throw invalid;
      await this.authRepository.updatePassword(stored.userId, passwordHash, manager);
      await this.authRepository.revokeAllForUser(stored.userId, manager);
    });
    return { message: 'Senha alterada. Entre com a nova senha.' };
  }

  async changePassword(userId: string, input: ChangePasswordInput, userAgent: string | null): Promise<IssuedSession> {
    const user = await this.authRepository.findActiveWithRoles(userId);
    if (!user) throw invalidSession();
    const valid = await this.passwordHasher.verify(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new DomainException('VALIDATION_FAILED', 'Confira os campos destacados.', HttpStatus.BAD_REQUEST, [
        { field: 'currentPassword', message: 'A senha atual não confere.' },
      ]);
    }
    const passwordHash = await this.passwordHasher.hash(input.newPassword);
    await this.authRepository.transaction(async (manager) => {
      await this.authRepository.updatePassword(userId, passwordHash, manager);
      await this.authRepository.revokeAllForUser(userId, manager);
    });
    return this.issueSession(userId, userAgent, randomUUID());
  }

  async sessionUser(userId: string): Promise<SessionUser> {
    const user = await this.authRepository.findWithProfile(userId);
    if (!user) throw invalidSession();
    const partner = await this.authRepository.findPartnerByUser(userId);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.profile?.avatarUrl ?? null,
      roles: user.roles.map((role) => role.code as RoleCode),
      partner: partner
        ? {
            id: partner.id,
            kind: partner.kind as PartnerKind,
            status: partner.status as PartnerStatus,
            tradeName: partner.tradeName,
          }
        : null,
      pushTopic: user.pushTopic,
    };
  }

  verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    return this.jwtService.verifyAsync<AccessTokenPayload>(token);
  }

  private async issueSession(userId: string, userAgent: string | null, familyId: string): Promise<IssuedSession> {
    const session = await this.createSessionTokens(userId, userAgent, familyId);
    return { accessToken: session.accessToken, refreshToken: session.refreshToken, user: await this.sessionUser(userId) };
  }

  private async createSessionTokens(
    userId: string,
    userAgent: string | null,
    familyId: string,
    manager?: Parameters<AuthRepository['createRefreshToken']>[1],
  ) {
    const user = await this.authRepository.findActiveWithRoles(userId);
    if (!user) throw invalidSession();
    const payload: AccessTokenPayload = { sub: user.id, roles: user.roles.map((role) => role.code as RoleCode) };
    const accessToken = await this.jwtService.signAsync(payload);
    const refreshToken = generateOpaqueToken();
    const ttlMs = this.config.get('REFRESH_TTL_DAYS') * 24 * 60 * 60 * 1000;
    const stored = await this.authRepository.createRefreshToken(
      {
        userId,
        familyId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + ttlMs),
        userAgent: userAgent ? userAgent.slice(0, 300) : null,
      },
      manager,
    );
    return { accessToken, refreshToken, refreshTokenId: stored.id };
  }

  private verificationRequired(): boolean {
    return this.config.get('EMAIL_VERIFICATION_REQUIRED') && this.config.get('MAIL_ENABLED');
  }

  private hashCode(userId: string, code: string): string {
    return createHmac('sha256', this.config.get('JWT_ACCESS_SECRET')).update(`${userId}:${code}`).digest('hex');
  }

  private codeMatches(storedHash: string, userId: string, code: string): boolean {
    const expected = Buffer.from(storedHash, 'hex');
    const actual = Buffer.from(this.hashCode(userId, code), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private async sendVerificationCode(user: User): Promise<void> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.authRepository.createVerificationCode(user.id, this.hashCode(user.id, code), new Date(Date.now() + VERIFICATION_CODE_TTL_MS));
    const link = `${this.config.get('APP_URL')}/confirmar-email?email=${encodeURIComponent(user.email)}`;
    this.mailService.sendInBackground({
      to: user.email,
      subject: `Viajar+ | Seu código de confirmação: ${code}`,
      text: `Olá, ${user.name}!\n\nSeu código para confirmar o e-mail no Viajar+ é:\n\n${code}\n\nEle vale por 15 minutos. Digite o código em ${link}\n\nSe você não criou esta conta, ignore este e-mail.\n\nEquipe Viajar+`,
      html: `<p>Olá, ${this.escapeHtml(user.name)}!</p><p>Seu código para confirmar o e-mail no Viajar+ é:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>Ele vale por 15 minutos. <a href="${link}">Abrir a tela de confirmação</a></p><p>Se você não criou esta conta, ignore este e-mail.</p><p>Equipe Viajar+</p>`,
    });
  }

  private assertActive(user: User): void {
    if (user.status !== 'active') {
      throw new DomainException(
        'ACCOUNT_SUSPENDED',
        'Sua conta está suspensa. Fale com o suporte do Viajar+.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private invalidCredentials(): DomainException {
    return new DomainException('INVALID_CREDENTIALS', 'E-mail ou senha incorretos.', HttpStatus.UNAUTHORIZED);
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
  }
}
