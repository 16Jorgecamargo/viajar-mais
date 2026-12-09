import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { AuditEntry, AuditRepository } from './audit.repository';

const sensitiveKeys = ['password', 'currentPassword', 'newPassword', 'token', 'document'];

@Injectable()
export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

  record(entry: AuditEntry, manager?: EntityManager): Promise<void> {
    return this.auditRepository.insert({ ...entry, payload: this.redact(entry.payload) }, manager);
  }

  private redact(payload: Record<string, unknown> | null): Record<string, unknown> | null {
    if (!payload) return null;
    return Object.fromEntries(
      Object.entries(payload).map(([key, value]) => [key, sensitiveKeys.includes(key) ? '[redacted]' : value]),
    );
  }
}
