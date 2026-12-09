import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PartnerKind } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { DomainException } from '../../common/errors/domain.exception';
import { AuthenticatedRequest } from '../../common/http/authenticated-request';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';

export const PARTNER_KIND_KEY = 'partnerKind';

export const RequirePartner = (kind: PartnerKind) => SetMetadata(PARTNER_KIND_KEY, kind);

export interface ApprovedPartner {
  id: string;
  userId: string;
  kind: PartnerKind;
  tradeName: string;
}

interface PartnerRequest extends AuthenticatedRequest {
  partner?: ApprovedPartner;
}

const kindLabels: Record<PartnerKind, string> = {
  lodging: 'hospedagens',
  experience: 'experiências',
};

@Injectable()
export class ApprovedPartnerGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const kind = this.reflector.getAllAndOverride<PartnerKind | undefined>(PARTNER_KIND_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<PartnerRequest>();
    if (!request.user) {
      throw new DomainException('UNAUTHENTICATED', 'Entre na sua conta para continuar.', HttpStatus.UNAUTHORIZED);
    }
    const profile = await this.dataSource.getRepository(PartnerProfile).findOne({ where: { userId: request.user.id } });
    if (!profile || profile.status !== 'approved') {
      throw new DomainException(
        'PARTNER_NOT_APPROVED',
        'Sua parceria ainda não foi aprovada. Assim que a equipe aprovar, você poderá cadastrar anúncios.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (kind && profile.kind !== kind) {
      throw new DomainException(
        'FORBIDDEN',
        `Sua parceria não permite gerenciar ${kindLabels[kind]}.`,
        HttpStatus.FORBIDDEN,
      );
    }
    request.partner = {
      id: profile.id,
      userId: profile.userId,
      kind: profile.kind as PartnerKind,
      tradeName: profile.tradeName,
    };
    return true;
  }
}

export const CurrentPartner = createParamDecorator((_data: unknown, context: ExecutionContext): ApprovedPartner => {
  const request = context.switchToHttp().getRequest<PartnerRequest>();
  return request.partner as ApprovedPartner;
});
