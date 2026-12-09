import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleCode } from '@viajar/contracts';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';
import { DomainException } from '../../../common/errors/domain.exception';
import { AuthenticatedRequest, AuthenticatedUser } from '../../../common/http/authenticated-request';
import { ACCESS_COOKIE } from '../../../common/http/cookies';
import { AuthRepository } from '../auth.repository';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
    private readonly authRepository: AuthRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.resolveUser(request);
    if (user) {
      request.user = user;
      return true;
    }
    if (isPublic) return true;
    throw new DomainException('UNAUTHENTICATED', 'Entre na sua conta para continuar.', HttpStatus.UNAUTHORIZED);
  }

  private async resolveUser(request: AuthenticatedRequest): Promise<AuthenticatedUser | null> {
    const token = this.extractToken(request);
    if (!token) return null;
    try {
      const payload = await this.authService.verifyAccessToken(token);
      const user = await this.authRepository.findActiveWithRoles(payload.sub);
      if (!user || user.status !== 'active') return null;
      return { id: user.id, email: user.email, roles: user.roles.map((role) => role.code as RoleCode) };
    } catch {
      return null;
    }
  }

  private extractToken(request: AuthenticatedRequest): string | null {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    const fromCookie = cookies?.[ACCESS_COOKIE];
    if (fromCookie) return fromCookie;
    const header = request.headers.authorization;
    if (header?.startsWith('Bearer ')) return header.slice(7);
    return null;
  }
}
