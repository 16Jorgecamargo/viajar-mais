import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminPartner,
  AdminPartnerPage,
  PartnerApplicationInput,
  PartnerKind,
  PartnerProfile as PartnerProfileView,
  PartnerStatus,
  RejectPartnerInput,
  RoleCode,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { mapPage } from '../../common/pagination/paginate';
import { NotificationsService } from '../notifications/notifications.service';
import { PartnerProfile } from './entities/partner-profile.entity';
import { PartnersRepository } from './partners.repository';

const roleByKind: Record<PartnerKind, RoleCode> = {
  lodging: 'lodging_owner',
  experience: 'experience_provider',
};

export function toPartnerView(profile: PartnerProfile): PartnerProfileView {
  return {
    id: profile.id,
    userId: profile.userId,
    kind: profile.kind as PartnerKind,
    tradeName: profile.tradeName,
    document: profile.document,
    phone: profile.phone,
    description: profile.description,
    status: profile.status as PartnerStatus,
    reviewedAt: profile.reviewedAt ? new Date(profile.reviewedAt).toISOString() : null,
    rejectionReason: profile.rejectionReason,
    createdAt: new Date(profile.createdAt).toISOString(),
  };
}

function toAdminPartner(profile: PartnerProfile): AdminPartner {
  return {
    ...toPartnerView(profile),
    applicant: { id: profile.user.id, name: profile.user.name, email: profile.user.email },
  };
}

@Injectable()
export class PartnersService {
  constructor(
    private readonly partnersRepository: PartnersRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async apply(userId: string, input: PartnerApplicationInput): Promise<PartnerProfileView> {
    const existing = await this.partnersRepository.findByUser(userId);
    if (existing && existing.status !== 'rejected') {
      throw new DomainException(
        'PARTNER_ALREADY_APPLIED',
        existing.status === 'pending'
          ? 'Sua solicitação de parceria já está em análise.'
          : 'Você já tem uma parceria registrada.',
        HttpStatus.CONFLICT,
      );
    }
    const profile = existing ?? this.partnersRepository.build({ userId });
    Object.assign(profile, {
      kind: input.kind,
      tradeName: input.tradeName,
      document: input.document,
      phone: input.phone,
      description: input.description,
      status: 'pending',
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
    });
    const saved = await this.partnersRepository.save(profile);
    await this.notificationsService.notifyAdmins({
      type: 'system',
      title: 'Nova solicitação de parceria',
      body: `${saved.tradeName} pediu acesso como ${saved.kind === 'lodging' ? 'hospedagem' : 'prestador de experiências'}.`,
      link: '/admin/parceiros',
    });
    return toPartnerView(saved);
  }

  async mine(userId: string): Promise<{ partner: PartnerProfileView | null }> {
    const profile = await this.partnersRepository.findByUser(userId);
    return { partner: profile ? toPartnerView(profile) : null };
  }

  async list(status: PartnerStatus | undefined, page: number, pageSize: number): Promise<AdminPartnerPage> {
    const [result, counts] = await Promise.all([
      this.partnersRepository.list(status, page, pageSize),
      this.partnersRepository.statusCounts(),
    ]);
    return { ...mapPage(result, toAdminPartner), counts };
  }

  async get(partnerId: string): Promise<AdminPartner> {
    const profile = await this.partnersRepository.findWithUser(partnerId);
    if (!profile) throw notFound('Parceiro não encontrado.');
    return toAdminPartner(profile);
  }

  async approve(adminId: string, partnerId: string): Promise<AdminPartner> {
    const approved = await this.partnersRepository.transaction(async (manager) => {
      const profile = await this.findPending(partnerId, manager);
      profile.status = 'approved';
      profile.reviewedBy = adminId;
      profile.reviewedAt = new Date();
      profile.rejectionReason = null;
      await this.partnersRepository.save(profile, manager);
      await this.partnersRepository.grantRole(profile.userId, roleByKind[profile.kind as PartnerKind], manager);
      return profile;
    });
    await this.notificationsService.notify(approved.userId, {
      type: 'partner_approved',
      title: 'Parceria aprovada',
      body: `Boas-vindas, ${approved.tradeName}! Seu acesso de parceiro foi liberado e você já pode cadastrar seus anúncios.`,
      link: '/parceiro',
    });
    return toAdminPartner(approved);
  }

  async reject(adminId: string, partnerId: string, input: RejectPartnerInput): Promise<AdminPartner> {
    const rejected = await this.partnersRepository.transaction(async (manager) => {
      const profile = await this.findPending(partnerId, manager);
      profile.status = 'rejected';
      profile.reviewedBy = adminId;
      profile.reviewedAt = new Date();
      profile.rejectionReason = input.reason;
      await this.partnersRepository.save(profile, manager);
      return profile;
    });
    await this.notificationsService.notify(rejected.userId, {
      type: 'partner_rejected',
      title: 'Solicitação de parceria recusada',
      body: `Sua solicitação não foi aprovada. Motivo: ${input.reason} Você pode corrigir os dados e enviar de novo.`,
      link: '/conta/parceria',
    });
    return toAdminPartner(rejected);
  }

  private async findPending(partnerId: string, manager: Parameters<PartnersRepository['findWithUser']>[1]) {
    const profile = await this.partnersRepository.findWithUser(partnerId, manager);
    if (!profile) throw notFound('Solicitação de parceria não encontrada.');
    if (profile.status !== 'pending') {
      throw new DomainException('CONFLICT', 'Esta solicitação já foi analisada.', HttpStatus.CONFLICT);
    }
    return profile;
  }
}
