import { Injectable } from '@nestjs/common';
import { Paginated, PartnerStatus, PartnerStatusCounts, RoleCode } from '@viajar/contracts';
import { DataSource, EntityManager } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { Role } from '../auth/entities/role.entity';
import { User } from '../users/entities/user.entity';
import { PartnerProfile } from './entities/partner-profile.entity';

@Injectable()
export class PartnersRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  findByUser(userId: string): Promise<PartnerProfile | null> {
    return this.dataSource.getRepository(PartnerProfile).findOne({ where: { userId } });
  }

  findWithUser(id: string, manager: EntityManager = this.dataSource.manager): Promise<PartnerProfile | null> {
    return manager.getRepository(PartnerProfile).findOne({ where: { id }, relations: { user: true } });
  }

  save(profile: PartnerProfile, manager: EntityManager = this.dataSource.manager): Promise<PartnerProfile> {
    return manager.getRepository(PartnerProfile).save(profile);
  }

  build(values: Partial<PartnerProfile>): PartnerProfile {
    return this.dataSource.getRepository(PartnerProfile).create(values);
  }

  list(status: PartnerStatus | undefined, page: number, pageSize: number): Promise<Paginated<PartnerProfile>> {
    const query = this.dataSource
      .getRepository(PartnerProfile)
      .createQueryBuilder('partner')
      .innerJoinAndSelect('partner.user', 'user')
      .orderBy('partner.createdAt', 'DESC')
      .addOrderBy('partner.id', 'DESC');
    if (status) query.where('partner.status = :status', { status });
    return paginate(query, page, pageSize);
  }

  async statusCounts(): Promise<PartnerStatusCounts> {
    const rows = await this.dataSource
      .getRepository(PartnerProfile)
      .createQueryBuilder('partner')
      .select('partner.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('partner.status')
      .getRawMany<{ status: PartnerStatus; total: number | string }>();
    const counts: PartnerStatusCounts = { pending: 0, approved: 0, rejected: 0, suspended: 0 };
    for (const row of rows) {
      if (row.status in counts) counts[row.status] = Number(row.total);
    }
    return counts;
  }

  async grantRole(userId: string, roleCode: RoleCode, manager: EntityManager): Promise<void> {
    const exists = await manager
      .createQueryBuilder()
      .select('1')
      .from('user_role', 'user_role')
      .where('user_role.user_id = :userId AND user_role.role_code = :roleCode', { userId, roleCode })
      .getRawOne();
    if (exists) return;
    await manager.createQueryBuilder().relation(User, 'roles').of(userId).add(roleCode);
  }

  roleExists(code: RoleCode): Promise<boolean> {
    return this.dataSource.getRepository(Role).exists({ where: { code } });
  }
}
