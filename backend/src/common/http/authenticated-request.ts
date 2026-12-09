import { RoleCode } from '@viajar/contracts';
import { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: RoleCode[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export function clientIp(request: Request): string | null {
  return request.ip ?? request.socket?.remoteAddress ?? null;
}
