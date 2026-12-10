import { PartnerKind, PartnerStatus, RoleCode } from '@viajar/contracts';
import { hash } from 'bcrypt';
import { EntityManager } from 'typeorm';
import { Role } from '../../modules/auth/entities/role.entity';
import { generatePushTopic } from '../../modules/auth/token.util';
import { LoyaltyAccount } from '../../modules/loyalty/entities/loyalty-account.entity';
import { PartnerProfile } from '../../modules/partners/entities/partner-profile.entity';
import { UserProfile } from '../../modules/users/entities/user-profile.entity';
import { User } from '../../modules/users/entities/user.entity';
import { upsertBy } from './seed-helpers';

export const DEMO_PASSWORD = 'Viajar@2026';

interface DemoUser {
  key: 'admin' | 'tourist' | 'lodging' | 'experiences' | 'pending';
  email: string;
  name: string;
  phone: string;
  city: string;
  roles: RoleCode[];
  partner?: { kind: PartnerKind; status: PartnerStatus; tradeName: string; document: string; description: string };
}

const demoUsers: DemoUser[] = [
  {
    key: 'admin',
    email: 'admin@viajar.local',
    name: 'Equipe Viajar+',
    phone: '(41) 3200-1000',
    city: 'Curitiba',
    roles: ['tourist', 'admin'],
  },
  {
    key: 'tourist',
    email: 'turista@viajar.local',
    name: 'Marina Souza',
    phone: '(41) 99876-1234',
    city: 'Curitiba',
    roles: ['tourist'],
  },
  {
    key: 'lodging',
    email: 'hospedagem@viajar.local',
    name: 'Carlos Mendes',
    phone: '(42) 99911-2233',
    city: 'Guarapuava',
    roles: ['tourist', 'lodging_owner'],
    partner: {
      kind: 'lodging',
      status: 'approved',
      tradeName: 'Rede Pinhão Hospedagens',
      document: '11222333000181',
      description: 'Rede de hotéis, pousadas, chalés, resorts e casas de temporada em várias regiões do Paraná.',
    },
  },
  {
    key: 'experiences',
    email: 'experiencias@viajar.local',
    name: 'Júlia Ferreira',
    phone: '(43) 99822-4455',
    city: 'Londrina',
    roles: ['tourist', 'experience_provider'],
    partner: {
      kind: 'experience',
      status: 'approved',
      tradeName: 'Rotas do Paraná Experiências',
      document: '44555666000181',
      description: 'Passeios guiados, trilhas, aventura e mesa regional com guias locais em todo o estado.',
    },
  },
  {
    key: 'pending',
    email: 'parceiro.pendente@viajar.local',
    name: 'Rafael Lima',
    phone: '(41) 99733-6677',
    city: 'Morretes',
    roles: ['tourist'],
    partner: {
      kind: 'lodging',
      status: 'pending',
      tradeName: 'Recanto da Serra Hospedagem',
      document: '77888999000181',
      description: 'Pousada familiar de seis quartos ao pé da Serra do Mar, perto do centro histórico de Morretes.',
    },
  },
];

export type TravelerKey = 'ana' | 'thiago' | 'fernanda' | 'lucas';

interface DemoTraveler {
  key: TravelerKey;
  email: string;
  name: string;
  phone: string;
  city: string;
}

const demoTravelers: DemoTraveler[] = [
  { key: 'ana', email: 'ana.ribeiro@viajar.local', name: 'Ana Paula Ribeiro', phone: '(43) 99641-2087', city: 'Londrina' },
  { key: 'thiago', email: 'thiago.nakamura@viajar.local', name: 'Thiago Nakamura', phone: '(44) 99718-3352', city: 'Maringá' },
  { key: 'fernanda', email: 'fernanda.kowalski@viajar.local', name: 'Fernanda Kowalski', phone: '(42) 99852-7641', city: 'Ponta Grossa' },
  { key: 'lucas', email: 'lucas.bortolini@viajar.local', name: 'Lucas Bortolini', phone: '(45) 99923-5108', city: 'Cascavel' },
];

export type DemoUsers = Record<DemoUser['key'], User> & {
  partners: Record<'lodging' | 'experiences', PartnerProfile>;
  travelers: Record<TravelerKey, User>;
};

async function upsertDemoAccount(
  manager: EntityManager,
  account: { email: string; name: string; phone: string; city: string; roles: RoleCode[]; marketingOptIn: boolean },
  passwordHash: string,
): Promise<User> {
  const existing = await manager.getRepository(User).findOne({ where: { email: account.email }, withDeleted: true });
  const user = await upsertBy(
    manager,
    User,
    { email: account.email },
    {
      name: account.name,
      phone: account.phone,
      status: 'active',
      passwordHash: existing?.passwordHash ?? passwordHash,
      pushTopic: existing?.pushTopic ?? generatePushTopic(),
      emailVerifiedAt: existing?.emailVerifiedAt ?? new Date(),
      deletedAt: null,
    },
  );
  user.roles = await manager.getRepository(Role).findBy(account.roles.map((code) => ({ code })));
  await manager.getRepository(User).save(user);
  await upsertBy(
    manager,
    UserProfile,
    { userId: user.id },
    { city: account.city, marketingOptIn: account.marketingOptIn, ...(existing ? {} : { acceptedTermsAt: new Date() }) },
  );
  const loyalty = await manager.getRepository(LoyaltyAccount).findOne({ where: { userId: user.id } });
  if (!loyalty) await manager.getRepository(LoyaltyAccount).insert({ userId: user.id });
  return user;
}

export async function seedUsers(manager: EntityManager, bcryptRounds: number): Promise<DemoUsers> {
  const passwordHash = await hash(DEMO_PASSWORD, bcryptRounds);
  const users = {} as Record<DemoUser['key'], User>;
  const partners = {} as Record<'lodging' | 'experiences', PartnerProfile>;
  const admin = { id: '' };
  for (const demo of demoUsers) {
    const user = await upsertDemoAccount(manager, { ...demo, marketingOptIn: demo.key === 'tourist' }, passwordHash);
    users[demo.key] = user;
    if (demo.key === 'admin') admin.id = user.id;
  }
  for (const demo of demoUsers) {
    if (!demo.partner) continue;
    const approved = demo.partner.status === 'approved';
    const profile = await upsertBy(
      manager,
      PartnerProfile,
      { userId: users[demo.key].id },
      {
        kind: demo.partner.kind,
        tradeName: demo.partner.tradeName,
        document: demo.partner.document,
        phone: demo.phone,
        description: demo.partner.description,
        status: demo.partner.status,
        reviewedBy: approved ? admin.id : null,
        reviewedAt: approved ? new Date('2026-11-02T13:00:00Z') : null,
        rejectionReason: null,
      },
    );
    if (demo.key === 'lodging' || demo.key === 'experiences') partners[demo.key] = profile;
  }
  const travelers = {} as Record<TravelerKey, User>;
  for (const traveler of demoTravelers) {
    travelers[traveler.key] = await upsertDemoAccount(
      manager,
      { ...traveler, roles: ['tourist'], marketingOptIn: traveler.key === 'ana' || traveler.key === 'lucas' },
      passwordHash,
    );
  }
  return { ...users, partners, travelers };
}
