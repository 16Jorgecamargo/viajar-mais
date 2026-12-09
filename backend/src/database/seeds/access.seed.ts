import { RoleCode } from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { Permission } from '../../modules/auth/entities/permission.entity';
import { Role } from '../../modules/auth/entities/role.entity';
import { upsertBy } from './seed-helpers';

const permissions: Record<string, string> = {
  'profile.manage': 'Editar o próprio perfil, interesses e dados pessoais',
  'reservation.create': 'Criar, pagar, alterar e cancelar as próprias reservas',
  'review.create': 'Avaliar serviços contratados e concluídos',
  'favorite.manage': 'Salvar e remover favoritos',
  'itinerary.manage': 'Criar e editar roteiros de viagem',
  'loyalty.redeem': 'Consultar pontos e resgatar benefícios',
  'partner.apply': 'Solicitar cadastro como parceiro comercial',
  'accommodation.manage': 'Cadastrar e editar estabelecimentos e acomodações',
  'availability.manage': 'Gerenciar calendário, tarifas e bloqueios',
  'experience.manage': 'Cadastrar e editar experiências turísticas',
  'session.manage': 'Gerenciar horários e vagas das experiências',
  'partner.reservation.manage': 'Acompanhar, concluir e cancelar reservas recebidas',
  'review.reply': 'Responder avaliações dos próprios anúncios',
  'partner.approve': 'Aprovar ou recusar cadastros de parceiros',
  'listing.moderate': 'Aprovar, recusar ou suspender anúncios',
  'review.moderate': 'Moderar avaliações e denúncias',
  'user.manage': 'Suspender e reativar usuários',
  'content.manage': 'Publicar artigos, promoções e cupons',
  'report.view': 'Consultar indicadores e relatórios',
  'audit.view': 'Consultar o registro de auditoria',
};

const touristPermissions = [
  'profile.manage',
  'reservation.create',
  'review.create',
  'favorite.manage',
  'itinerary.manage',
  'loyalty.redeem',
  'partner.apply',
];

const roles: Record<RoleCode, { name: string; permissions: string[] }> = {
  tourist: { name: 'Turista', permissions: touristPermissions },
  lodging_owner: {
    name: 'Proprietário de hospedagem',
    permissions: ['accommodation.manage', 'availability.manage', 'partner.reservation.manage', 'review.reply'],
  },
  experience_provider: {
    name: 'Prestador de experiências',
    permissions: ['experience.manage', 'session.manage', 'partner.reservation.manage', 'review.reply'],
  },
  admin: { name: 'Administrador', permissions: Object.keys(permissions) },
};

export async function seedAccessControl(manager: EntityManager): Promise<void> {
  const savedPermissions = new Map<string, Permission>();
  for (const [code, description] of Object.entries(permissions)) {
    savedPermissions.set(code, await upsertBy(manager, Permission, { code }, { description }));
  }
  for (const [code, definition] of Object.entries(roles)) {
    const role = await upsertBy(manager, Role, { code }, { name: definition.name });
    role.permissions = definition.permissions.map((permission) => savedPermissions.get(permission) as Permission);
    await manager.getRepository(Role).save(role);
  }
}
