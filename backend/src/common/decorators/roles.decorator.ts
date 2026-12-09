import { SetMetadata } from '@nestjs/common';
import { RoleCode } from '@viajar/contracts';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: RoleCode[]) => SetMetadata(ROLES_KEY, roles);
