import { SetMetadata } from '@nestjs/common';

export const AUDITED_KEY = 'audited';

export interface AuditedOptions {
  action: string;
  entity: string;
}

export const Audited = (action: string, entity?: string) =>
  SetMetadata<string, AuditedOptions>(AUDITED_KEY, { action, entity: entity ?? action.split('.')[0] });
