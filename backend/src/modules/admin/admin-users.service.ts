import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AdminUser,
  AdminUserListQuery,
  Paginated,
  PartnerKind,
  PartnerStatus,
  RoleCode,
  UpdateUserRolesInput,
  UpdateUserStatusInput,
  UserStatus,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { User } from '../users/entities/user.entity';
import { AdminRepository } from './admin.repository';

const USER_NOT_FOUND = 'Usuário não encontrado.';
const partnerRoleKinds: Partial<Record<RoleCode, PartnerKind>> = {
  lodging_owner: 'lodging',
  experience_provider: 'experience',
};

function toAdminUser(user: User, partner: PartnerProfile | undefined): AdminUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    status: user.status as UserStatus,
    roles: (user.roles ?? []).map((role) => role.code as RoleCode).sort(),
    lastLoginAt: user.lastLoginAt ? new Date(user.lastLoginAt).toISOString() : null,
    createdAt: new Date(user.createdAt).toISOString(),
    partner: partner
      ? {
          id: partner.id,
          kind: partner.kind as PartnerKind,
          status: partner.status as PartnerStatus,
          tradeName: partner.tradeName,
        }
      : null,
  };
}

@Injectable()
export class AdminUsersService {
  constructor(private readonly adminRepository: AdminRepository) {}

  async list(query: AdminUserListQuery): Promise<Paginated<AdminUser>> {
    const [users, total] = await this.adminRepository.listUsers(
      { q: query.q, role: query.role, status: query.status },
      query.page,
      query.pageSize,
    );
    const partners = await this.adminRepository.partnersByUser(users.map((user) => user.id));
    return {
      data: users.map((user) => toAdminUser(user, partners.get(user.id))),
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }

  async updateStatus(adminId: string, userId: string, input: UpdateUserStatusInput): Promise<AdminUser> {
    if (adminId === userId && input.status === 'suspended') {
      throw new DomainException('CONFLICT', 'Você não pode suspender a própria conta.', HttpStatus.CONFLICT);
    }
    await this.adminRepository.transaction(async (manager) => {
      const user = await this.adminRepository.findUser(userId, manager);
      if (!user) throw notFound(USER_NOT_FOUND);
      await this.adminRepository.updateUserStatus(userId, input.status, manager);
      if (input.status === 'suspended') await this.adminRepository.revokeRefreshTokens(userId, manager);
    });
    return this.view(userId);
  }

  async updateRoles(adminId: string, userId: string, input: UpdateUserRolesInput): Promise<AdminUser> {
    const roles = [...new Set<RoleCode>(['tourist', ...input.roles])];
    if (adminId === userId && !roles.includes('admin')) {
      throw new DomainException('CONFLICT', 'Você não pode remover o seu próprio acesso de administrador.', HttpStatus.CONFLICT);
    }
    await this.adminRepository.transaction(async (manager) => {
      const user = await this.adminRepository.findUser(userId, manager);
      if (!user) throw notFound(USER_NOT_FOUND);
      const partners = await this.adminRepository.partnersByUser([userId]);
      const partner = partners.get(userId);
      for (const role of roles) {
        const kind = partnerRoleKinds[role];
        if (kind && (!partner || partner.status !== 'approved' || partner.kind !== kind)) {
          throw new DomainException(
            'PARTNER_NOT_APPROVED',
            'O papel de parceiro só pode ser dado a quem tem uma parceria aprovada do mesmo tipo.',
            HttpStatus.CONFLICT,
          );
        }
      }
      await this.adminRepository.replaceRoles(userId, roles, manager);
    });
    return this.view(userId);
  }

  private async view(userId: string): Promise<AdminUser> {
    const user = await this.adminRepository.findUser(userId);
    if (!user) throw notFound(USER_NOT_FOUND);
    const partners = await this.adminRepository.partnersByUser([userId]);
    return toAdminUser(user, partners.get(userId));
  }
}
