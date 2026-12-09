import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleCode } from '@viajar/contracts';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { DomainException } from '../errors/domain.exception';
import { AuthenticatedRequest } from '../http/authenticated-request';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<RoleCode[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user) {
      if (isPublic) return true;
      throw new DomainException('UNAUTHENTICATED', 'Entre na sua conta para continuar.', HttpStatus.UNAUTHORIZED);
    }
    const allowed = required.some((role) => request.user?.roles.includes(role));
    if (!allowed) {
      throw new DomainException('FORBIDDEN', 'Você não tem permissão para esta ação.', HttpStatus.FORBIDDEN);
    }
    return true;
  }
}
