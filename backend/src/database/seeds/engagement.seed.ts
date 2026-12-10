import { NotificationType, Season } from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { Category } from '../../modules/catalog/entities/category.entity';
import { Article } from '../../modules/content/entities/article.entity';
import { Promotion } from '../../modules/content/entities/promotion.entity';
import { Favorite } from '../../modules/favorites/entities/favorite.entity';
import { Benefit } from '../../modules/loyalty/entities/benefit.entity';
import { Coupon } from '../../modules/loyalty/entities/coupon.entity';
import { LoyaltyAccount } from '../../modules/loyalty/entities/loyalty-account.entity';
import { pointsExpiryFrom } from '../../modules/loyalty/loyalty-rules';
import { LoyaltyTransaction } from '../../modules/loyalty/entities/loyalty-transaction.entity';
import { Notification } from '../../modules/notifications/entities/notification.entity';
import { ReviewReport } from '../../modules/reviews/entities/review-report.entity';
import { Review } from '../../modules/reviews/entities/review.entity';
import { UserInterest } from '../../modules/users/entities/user-interest.entity';
import { GeoSeedResult } from './geo.seed';
import { ListingsSeedResult } from './listings.seed';
import { readingsData, rewardsData, seasonsData } from './seed-data';
import { insertIgnoringConflicts, slugify, upsertBy } from './seed-helpers';
import { DemoUsers } from './users.seed';

const benefitDiscounts: Record<string, { discountType: 'percent' | 'fixed'; discountValue: number }> = {
  'Desconto em experiência': { discountType: 'percent', discountValue: 5 },
  'Café da manhã': { discountType: 'fixed', discountValue: 4000 },
  'Uma noite a mais': { discountType: 'fixed', discountValue: 20000 },
};

const seasonWindows: Record<Season, { startsAt: string; endsAt: string; coupon: string; percent: number; title: string }> = {
  spring: { startsAt: '2026-09-22T03:00:00Z', endsAt: '2026-12-21T03:00:00Z', coupon: 'PRIMAVERA10', percent: 10, title: 'Primavera no Paraná' },
  summer: { startsAt: '2026-12-21T03:00:00Z', endsAt: '2027-03-20T03:00:00Z', coupon: 'VERAO10', percent: 10, title: 'Verão no Paraná' },
  autumn: { startsAt: '2027-03-20T03:00:00Z', endsAt: '2027-06-21T03:00:00Z', coupon: 'OUTONO10', percent: 10, title: 'Outono no Paraná' },
  winter: { startsAt: '2027-06-21T03:00:00Z', endsAt: '2027-09-22T03:00:00Z', coupon: 'INVERNO15', percent: 15, title: 'Inverno no Paraná' },
};

export const LOYALTY_TIER_THRESHOLDS = { pinhao: 500, araucaria: 1500 };

function tierFor(lifetimePoints: number): string {
  if (lifetimePoints >= LOYALTY_TIER_THRESHOLDS.araucaria) return 'araucaria';
  if (lifetimePoints >= LOYALTY_TIER_THRESHOLDS.pinhao) return 'pinhao';
  return 'semente';
}

async function seedLoyalty(manager: EntityManager, users: DemoUsers): Promise<void> {
  const benefits = new Map<string, Benefit>();
  for (const reward of rewardsData) {
    const discount = benefitDiscounts[reward.title];
    benefits.set(
      reward.title,
      await upsertBy(manager, Benefit, { name: reward.title }, { description: reward.text, costPoints: reward.points, ...discount, active: true }),
    );
  }
  await upsertBy(
    manager,
    Benefit,
    { name: 'Dez por cento em hospedagem' },
    { description: 'Dez por cento em uma reserva de hospedagem.', costPoints: 400, discountType: 'percent', discountValue: 10, active: true },
  );
  await upsertBy(
    manager,
    Coupon,
    { code: 'BEMVINDO10' },
    {
      description: 'Dez por cento na primeira reserva acima de R$ 200.',
      discountType: 'percent',
      discountValue: 10,
      minTotalCents: 20000,
      validFrom: new Date('2026-11-01T03:00:00Z'),
      validUntil: new Date('2027-12-31T03:00:00Z'),
      maxUses: 500,
      userId: null,
      active: true,
    },
  );
  const tourist = users.tourist;
  const redeemedBenefit = benefits.get('Desconto em experiência') as Benefit;
  const personalCoupon = await upsertBy(
    manager,
    Coupon,
    { code: 'PINHAO-MARINA5' },
    {
      description: 'Benefício resgatado: cinco por cento em um passeio.',
      discountType: 'percent',
      discountValue: 5,
      minTotalCents: 0,
      validFrom: new Date('2026-10-01T03:00:00Z'),
      validUntil: new Date('2027-10-01T03:00:00Z'),
      maxUses: 1,
      userId: tourist.id,
      active: true,
    },
  );
  const redeemExists = await manager
    .getRepository(LoyaltyTransaction)
    .exists({ where: { accountId: tourist.id, type: 'redeem', benefitId: redeemedBenefit.id } });
  if (!redeemExists) {
    await manager.getRepository(LoyaltyTransaction).save(
      manager.getRepository(LoyaltyTransaction).create({
        accountId: tourist.id,
        type: 'redeem',
        points: redeemedBenefit.costPoints,
        benefitId: redeemedBenefit.id,
        couponId: personalCoupon.id,
        description: `Resgate: ${redeemedBenefit.name}`,
        createdAt: new Date('2026-10-01T15:00:00Z'),
      }),
    );
  }
  for (const user of [tourist, ...Object.values(users.travelers)]) {
    await recomputeLoyaltyAccount(manager, user.id);
  }
}

async function recomputeLoyaltyAccount(manager: EntityManager, accountId: string): Promise<void> {
  const totals = await manager
    .getRepository(LoyaltyTransaction)
    .createQueryBuilder('transaction')
    .select("SUM(CASE WHEN transaction.type = 'earn' THEN transaction.points ELSE 0 END)", 'earned')
    .addSelect("SUM(CASE WHEN transaction.type IN ('redeem', 'reverse') THEN transaction.points ELSE 0 END)", 'spent')
    .where('transaction.accountId = :accountId', { accountId })
    .getRawOne<{ earned: number | null; spent: number | null }>();
  const earned = Number(totals?.earned ?? 0);
  const spent = Number(totals?.spent ?? 0);
  const balance = Math.max(0, earned - spent);
  const lastActivity = await manager
    .getRepository(LoyaltyTransaction)
    .findOne({ where: { accountId }, order: { createdAt: 'DESC' } });
  await manager.getRepository(LoyaltyAccount).update(
    { userId: accountId },
    {
      lifetimePoints: earned,
      balance,
      tier: tierFor(earned),
      pointsExpireAt: balance > 0 && lastActivity ? pointsExpiryFrom(new Date(lastActivity.createdAt)) : null,
    },
  );
}

async function seedPromotions(manager: EntityManager): Promise<void> {
  for (const season of seasonsData) {
    const window = seasonWindows[season.id as Season];
    const coupon = await upsertBy(
      manager,
      Coupon,
      { code: window.coupon },
      {
        description: `${window.percent}% de desconto na temporada: ${season.label.toLowerCase()}.`,
        discountType: 'percent',
        discountValue: window.percent,
        minTotalCents: 15000,
        validFrom: new Date(window.startsAt),
        validUntil: new Date(window.endsAt),
        maxUses: null,
        userId: null,
        active: true,
      },
    );
    await upsertBy(
      manager,
      Promotion,
      { title: window.title },
      {
        subtitle: `${season.text} ${season.months}, use o cupom ${window.coupon} e ganhe ${window.percent}% de desconto.`,
        couponId: coupon.id,
        season: season.id,
        startsAt: new Date(window.startsAt),
        endsAt: new Date(window.endsAt),
        active: true,
      },
    );
  }
}

async function seedArticles(manager: EntityManager, users: DemoUsers, geo: GeoSeedResult): Promise<void> {
  for (const [index, reading] of readingsData.entries()) {
    const body = reading.paragraphs
      .map((paragraph) => (paragraph.startsWith('Dica:') ? `**Dica:**${paragraph.slice(5)}` : paragraph))
      .join('\n\n');
    await upsertBy(
      manager,
      Article,
      { slug: slugify(reading.title) },
      {
        title: reading.title,
        excerpt: reading.lead,
        body,
        coverImage: reading.image,
        coverAlt: reading.alt,
        authorId: users.admin.id,
        destinationId: geo.destinationsBySlug.get(reading.destination)?.id ?? null,
        status: 'published',
        publishedAt: new Date(Date.UTC(2026, 10, 3 + index * 7, 12)),
      },
    );
  }
}

interface SeedNotification {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt?: string;
}

async function seedNotifications(manager: EntityManager, users: DemoUsers): Promise<void> {
  const items: SeedNotification[] = [
    {
      userId: users.tourist.id,
      type: 'system',
      title: 'Boas-vindas ao Viajar+',
      body: 'Sua conta está pronta. Explore os destinos do Paraná e monte o seu primeiro roteiro.',
      link: '/explorar',
      read: true,
    },
    {
      userId: users.tourist.id,
      type: 'reservation_completed',
      title: 'Viagem concluída: Hotel dos Arenitos',
      body: 'Esperamos que a estadia em Vila Velha tenha sido boa. Conte como foi na sua avaliação.',
      link: '/conta/reservas',
      read: true,
    },
    {
      userId: users.tourist.id,
      type: 'loyalty_points',
      title: 'Você ganhou 17 pontos',
      body: 'A experiência Cânion Guartelá a pé foi concluída e os pontos já estão no seu saldo.',
      link: '/conta/fidelidade',
      read: false,
    },
    {
      userId: users.tourist.id,
      type: 'benefit_redeemed',
      title: 'Benefício resgatado',
      body: 'O cupom PINHAO-MARINA5 dá cinco por cento de desconto no seu próximo passeio.',
      link: '/conta/fidelidade',
      read: false,
    },
    {
      userId: users.tourist.id,
      type: 'system',
      title: 'Primavera no Paraná',
      body: 'Ipê amarelo, jardim aberto e cachoeira cheia. Use o cupom PRIMAVERA10 até 20 de dezembro.',
      link: '/explorar',
      read: false,
    },
    {
      userId: users.tourist.id,
      type: 'reservation_completed',
      title: 'Como foi o passeio Mirantes da Angra Doce?',
      body: 'Sua experiência em Ribeirão Claro foi concluída. Conte para outros viajantes como foi o pôr do sol na represa.',
      link: '/conta/avaliacoes',
      read: false,
      createdAt: '2026-11-22T21:00:00Z',
    },
    {
      userId: users.tourist.id,
      type: 'reservation_confirmed',
      title: 'Reserva confirmada: Pousada das Cascatas',
      body: 'Pagamento aprovado. Sua suíte em Prudentópolis está garantida e o comprovante já está disponível.',
      link: '/conta/reservas/VJ-DEMO30',
      read: true,
      createdAt: '2026-12-04T13:10:00Z',
    },
    {
      userId: users.lodging.id,
      type: 'review_received',
      title: 'Nova avaliação: Hotel dos Arenitos',
      body: 'Marina Souza deu nota 4 para a estadia. Responda para mostrar que você acompanha os hóspedes.',
      link: '/parceiro/avaliacoes',
      read: false,
    },
    {
      userId: users.experiences.id,
      type: 'review_received',
      title: 'Nova avaliação: Cânion Guartelá a pé',
      body: 'Marina Souza deu nota 4 para a experiência.',
      link: '/parceiro/avaliacoes',
      read: false,
    },
    {
      userId: users.admin.id,
      type: 'system',
      title: 'Nova solicitação de parceria',
      body: 'Recanto da Serra Hospedagem pediu acesso como hospedagem.',
      link: '/admin/parceiros',
      read: false,
    },
    {
      userId: users.pending.id,
      type: 'system',
      title: 'Recebemos sua solicitação de parceria',
      body: 'A equipe do Viajar+ vai analisar os dados do Recanto da Serra Hospedagem e avisar por aqui.',
      link: '/seja-parceiro',
      read: false,
    },
  ];
  for (const [index, item] of items.entries()) {
    const existing = await manager
      .getRepository(Notification)
      .findOne({ where: { userId: item.userId, type: item.type, title: item.title } });
    if (existing) continue;
    const createdAt = item.createdAt ? new Date(item.createdAt) : new Date(Date.UTC(2026, 11, 1 + index, 14));
    await manager.getRepository(Notification).save(
      manager.getRepository(Notification).create({
        userId: item.userId,
        type: item.type,
        title: item.title,
        body: item.body,
        link: item.link,
        readAt: item.read ? new Date(createdAt.getTime() + 3_600_000) : null,
        createdAt,
      }),
    );
  }
}

async function seedTouristPreferences(
  manager: EntityManager,
  users: DemoUsers,
  geo: GeoSeedResult,
  listings: ListingsSeedResult,
): Promise<void> {
  const interestKeys = ['destination:natureza', 'destination:gastronomia', 'experience:aventura', 'accommodation:chale'];
  const categories = interestKeys
    .map((key) => geo.categoriesByKey.get(key))
    .filter((category): category is Category => Boolean(category));
  await insertIgnoringConflicts(
    manager,
    UserInterest,
    categories.map((category) => ({ userId: users.tourist.id, categoryId: category.id })),
  );
  const favoriteStay = listings.accommodationsBySlug.get('pousada-das-cascatas');
  const favoriteExperience = listings.experiencesBySlug.get('rapel-em-faxinal');
  await insertIgnoringConflicts(manager, Favorite, [
    ...(favoriteStay ? [{ userId: users.tourist.id, accommodationId: favoriteStay.id, experienceId: null }] : []),
    ...(favoriteExperience ? [{ userId: users.tourist.id, accommodationId: null, experienceId: favoriteExperience.id }] : []),
  ]);
}

export async function seedEngagement(
  manager: EntityManager,
  users: DemoUsers,
  geo: GeoSeedResult,
  listings: ListingsSeedResult,
): Promise<void> {
  await seedLoyalty(manager, users);
  await seedPromotions(manager);
  await seedArticles(manager, users, geo);
  await seedNotifications(manager, users);
  await seedTouristPreferences(manager, users, geo, listings);
  await seedReviewReports(manager, users);
}

const reportReasons = [
  'O comentário cita um funcionário pelo nome de forma ofensiva.',
  'Parece propaganda de outro estabelecimento, não uma experiência real.',
];

async function seedReviewReports(manager: EntityManager, users: DemoUsers): Promise<void> {
  const reviews = await manager
    .getRepository(Review)
    .createQueryBuilder('review')
    .where('review.status = :status', { status: 'published' })
    .andWhere('review.userId != :touristId', { touristId: users.tourist.id })
    .orderBy('review.rating', 'ASC')
    .addOrderBy('review.createdAt', 'ASC')
    .take(reportReasons.length)
    .getMany();
  await insertIgnoringConflicts(
    manager,
    ReviewReport,
    reviews.map((review, index) => ({
      reviewId: review.id,
      reporterId: users.tourist.id,
      reason: reportReasons[index],
      status: 'open',
    })),
  );
}
