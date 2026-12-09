import { Injectable } from '@nestjs/common';
import { AuditLogEntry, AuditLogQuery, Paginated } from '@viajar/contracts';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { AdminRepository } from './admin.repository';
import { periodBounds } from './reporting/dates';

@Injectable()
export class AdminAuditService {
  constructor(private readonly adminRepository: AdminRepository) {}

  async list(query: AuditLogQuery): Promise<Paginated<AuditLogEntry>> {
    const start = query.from ? periodBounds(query.from, query.from).start : undefined;
    const end = query.to ? periodBounds(query.to, query.to).end : undefined;
    const [logs, total] = await this.adminRepository.listAuditLogs(
      { actorId: query.actorId, action: query.action, entity: query.entity, start, end },
      query.page,
      query.pageSize,
    );
    return {
      data: logs.map((log) => ({
        id: log.id,
        actor: log.actor ? { id: log.actor.id, name: log.actor.name, email: log.actor.email } : null,
        action: log.action,
        entity: log.entity,
        entityId: log.entityId,
        payload: log.payload ?? null,
        ip: log.ip,
        createdAt: new Date(log.createdAt).toISOString(),
      })),
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }
}
