import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PinoLogger } from 'nestjs-pino';
import { Observable, mergeMap } from 'rxjs';
import { AUDITED_KEY, AuditedOptions } from '../../common/decorators/audited.decorator';
import { AuthenticatedRequest, clientIp } from '../../common/http/authenticated-request';
import { AuditService } from './audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(AuditInterceptor.name);
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const options = this.reflector.get<AuditedOptions | undefined>(AUDITED_KEY, context.getHandler());
    if (!options) return next.handle();
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return next.handle().pipe(
      mergeMap(async (result) => {
        const body = request.body && typeof request.body === 'object' ? (request.body as Record<string, unknown>) : null;
        try {
          await this.auditService.record({
            actorId: request.user?.id ?? null,
            action: options.action,
            entity: options.entity,
            entityId: typeof request.params?.id === 'string' ? request.params.id : null,
            payload: body && Object.keys(body).length > 0 ? body : null,
            ip: clientIp(request),
          });
        } catch (error) {
          this.logger.error({ err: error, action: options.action }, 'Failed to write audit log');
        }
        return result;
      }),
    );
  }
}
