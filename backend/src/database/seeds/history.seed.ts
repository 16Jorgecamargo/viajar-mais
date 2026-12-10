import { EntityManager } from 'typeorm';
import { ExperienceSession } from '../../modules/experiences/entities/experience-session.entity';
import { Coupon } from '../../modules/loyalty/entities/coupon.entity';
import { LoyaltyTransaction } from '../../modules/loyalty/entities/loyalty-transaction.entity';
import { PaymentTransaction } from '../../modules/payments/entities/payment-transaction.entity';
import { Receipt } from '../../modules/payments/entities/receipt.entity';
import { ReservationItem } from '../../modules/reservations/entities/reservation-item.entity';
import { Reservation } from '../../modules/reservations/entities/reservation.entity';
import { Review } from '../../modules/reviews/entities/review.entity';
import { User } from '../../modules/users/entities/user.entity';
import { Availability } from '../../modules/lodging/entities/availability.entity';
import { ListingsSeedResult } from './listings.seed';
import { addDays, saoPauloDate, saoPauloInstant, upsertBy } from './seed-helpers';
import { DemoUsers, TravelerKey } from './users.seed';

interface PastReview {
  rating: number;
  title: string;
  comment: string;
  partnerReply?: string;
}

interface PastLodging {
  code: string;
  traveler?: TravelerKey;
  kind: 'lodging';
  stay: string;
  room: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  method: 'demo_card' | 'demo_pix' | 'demo_boleto';
  review?: PastReview;
}

interface PastExperience {
  code: string;
  traveler?: TravelerKey;
  kind: 'experience';
  experience: string;
  date: string;
  time: string;
  participants: number;
  method: 'demo_card' | 'demo_pix' | 'demo_boleto';
  review?: PastReview;
}

const LAUNCH_COUPON = 'LANCAMENTO15';
const LAUNCH_COUPON_PERCENT = 15;
const launchCouponReservations = new Set(['VJ-DEMO02', 'VJ-DEMO05', 'VJ-DEMO09', 'VJ-DEMO14']);

async function seedLaunchCoupon(manager: EntityManager): Promise<Coupon> {
  return upsertBy(
    manager,
    Coupon,
    { code: LAUNCH_COUPON },
    {
      description: 'Quinze por cento na campanha de lançamento do Viajar+.',
      discountType: 'percent',
      discountValue: LAUNCH_COUPON_PERCENT,
      minTotalCents: 0,
      validFrom: new Date('2026-01-01T03:00:00Z'),
      validUntil: new Date('2026-09-30T03:00:00Z'),
      maxUses: 200,
      maxUsesPerUser: 2,
      userId: null,
      active: true,
    },
  );
}

const pastReservations: (PastLodging | PastExperience)[] = [
  {
    code: 'VJ-DEMO01',
    kind: 'lodging',
    stay: 'resort-beira-lago',
    room: 'Duplo',
    checkIn: '2026-01-10',
    checkOut: '2026-01-13',
    guests: 2,
    method: 'demo_card',
    review: {
      rating: 4,
      title: 'Piscina boa e pôr do sol no lago',
      comment:
        'A piscina curva é ainda mais bonita ao vivo e a praia de água doce fica a poucos passos. O quarto Duplo era amplo e limpo. Só o café da manhã de domingo atrasou um pouco por causa do movimento.',
    },
  },
  {
    code: 'VJ-DEMO02',
    kind: 'experience',
    experience: 'rafting-no-iguacu',
    date: '2026-03-14',
    time: '09:00',
    participants: 2,
    method: 'demo_pix',
    review: {
      rating: 5,
      title: 'Adrenalina com segurança',
      comment:
        'O instrutor explicou tudo antes de entrar no bote e conferiu colete e capacete de cada um. As corredeiras são fortes, mas em nenhum momento ficamos inseguros. Saímos encharcados e rindo.',
      partnerReply: 'Que bom que vocês curtiram, Marina! Voltem no verão, quando o rio fica ainda mais cheio.',
    },
  },
  {
    code: 'VJ-DEMO03',
    kind: 'lodging',
    stay: 'chale-entre-araucarias',
    room: 'Chalé de casal',
    checkIn: '2026-05-01',
    checkOut: '2026-05-04',
    guests: 2,
    method: 'demo_pix',
    review: {
      rating: 5,
      title: 'Lareira, pinhão e silêncio',
      comment:
        'Chalé aconchegante, lenha separada para a lareira e uma vista linda das araucárias. Fizemos pinhão na chapa à noite. A cozinha tem tudo o que precisa para preparar o jantar.',
      partnerReply: 'Obrigado pela visita! A fogueira fica à disposição de vocês na próxima temporada de pinhão.',
    },
  },
  {
    code: 'VJ-DEMO04',
    kind: 'lodging',
    stay: 'hotel-pe-de-cafe',
    room: 'Duplo',
    checkIn: '2026-06-12',
    checkOut: '2026-06-14',
    guests: 2,
    method: 'demo_card',
    review: {
      rating: 5,
      title: 'Café da manhã impecável',
      comment:
        'Hotel bem localizado em Londrina, com equipe atenciosa. O café da manhã tem bolo, pão de queijo e café coado na hora. Conseguimos ir a pé até o lago Igapó no fim da tarde.',
    },
  },
  {
    code: 'VJ-DEMO05',
    kind: 'lodging',
    stay: 'pousada-do-lampiao',
    room: 'Duplo',
    checkIn: '2026-07-18',
    checkOut: '2026-07-20',
    guests: 2,
    method: 'demo_boleto',
    review: {
      rating: 5,
      title: 'Charme de cidade histórica',
      comment:
        'A pousada fica perto do centro histórico e do rio. O jardim é lindo e o quarto estava sempre arrumado. Indicaram um restaurante ótimo de barreado e acertaram em cheio.',
    },
  },
  {
    code: 'VJ-DEMO06',
    kind: 'experience',
    experience: 'trem-da-serra-do-mar',
    date: '2026-07-19',
    time: '08:15',
    participants: 2,
    method: 'demo_card',
    review: {
      rating: 5,
      title: 'A serra inteira pela janela',
      comment:
        'Passeio inesquecível. Túneis, pontes e a mata atlântica de perto. Leve casaco: saímos de Curitiba no sol e encontramos neblina no alto da serra. Chegamos em Morretes na hora do almoço.',
    },
  },
  {
    code: 'VJ-DEMO07',
    kind: 'lodging',
    stay: 'chale-da-geada',
    room: 'Chalé de casal',
    checkIn: '2026-07-25',
    checkOut: '2026-07-27',
    guests: 2,
    method: 'demo_pix',
    review: {
      rating: 5,
      title: 'Geada de verdade',
      comment:
        'Acordamos com o campo branco de geada e a lareira ainda acesa. O chalé é bem vedado e quentinho. A vista do campo ao amanhecer vale a viagem até Palmas.',
    },
  },
  {
    code: 'VJ-DEMO08',
    kind: 'lodging',
    stay: 'hotel-dos-arenitos',
    room: 'Duplo',
    checkIn: '2026-09-05',
    checkOut: '2026-09-07',
    guests: 2,
    method: 'demo_card',
    review: {
      rating: 4,
      title: 'Ótima base para Vila Velha',
      comment:
        'Hotel confortável e muito perto do parque estadual. Quarto silencioso e cama boa. O Wi-Fi oscilou no segundo dia, mas a recepção resolveu rápido.',
      partnerReply: 'Obrigado pelo retorno, Marina. Já trocamos o roteador daquele andar.',
    },
  },
  {
    code: 'VJ-DEMO09',
    kind: 'experience',
    experience: 'canion-guartela-a-pe',
    date: '2026-09-06',
    time: '08:00',
    participants: 2,
    method: 'demo_pix',
    review: {
      rating: 4,
      title: 'Mirante que tira o fôlego',
      comment:
        'Trilha bem sinalizada e guia que conhece cada pedra do cânion. O mirante do rio Iapó é espetacular. Recomendo ir de manhã cedo, antes do calor apertar.',
    },
  },
  {
    code: 'VJ-DEMO10',
    kind: 'experience',
    experience: 'mirantes-da-angra-doce',
    date: '2026-11-21',
    time: '15:30',
    participants: 2,
    method: 'demo_pix',
  },
  {
    code: 'VJ-DEMO11',
    traveler: 'ana',
    kind: 'lodging',
    stay: 'pousada-das-cascatas',
    room: 'Duplo',
    checkIn: '2026-02-14',
    checkOut: '2026-02-16',
    guests: 2,
    method: 'demo_pix',
    review: {
      rating: 5,
      title: 'Acordar com barulho de cachoeira',
      comment:
        'Fomos no Carnaval fugindo da cidade e acertamos. A pousada é simples, mas muito bem cuidada, e o dono deu um mapa desenhado à mão com as quedas mais bonitas de Prudentópolis. O pão caseiro do café da manhã ainda chega quentinho.',
      partnerReply: 'Ana, obrigado pelo carinho! O mapa ganhou mais duas cachoeiras desde a sua visita.',
    },
  },
  {
    code: 'VJ-DEMO12',
    traveler: 'ana',
    kind: 'experience',
    experience: 'rapel-em-faxinal',
    date: '2026-04-18',
    time: '09:00',
    participants: 2,
    method: 'demo_card',
    review: {
      rating: 5,
      title: 'Primeiro rapel e já quero o segundo',
      comment:
        'Nunca tinha feito rapel e estava com medo. Os instrutores tiveram paciência, fizemos um treino na parede baixa antes e só depois descemos ao lado da cachoeira. Dá um friozinho na barriga, mas a vista lá de cima compensa tudo.',
    },
  },
  {
    code: 'VJ-DEMO13',
    traveler: 'ana',
    kind: 'experience',
    experience: 'mirantes-da-angra-doce',
    date: '2026-08-22',
    time: '15:30',
    participants: 2,
    method: 'demo_pix',
    review: {
      rating: 4,
      title: 'Pôr do sol na represa',
      comment:
        'Passeio tranquilo, bom para fazer em casal. O guia contou a história da represa e parou nos três mirantes no horário certo da luz. Só achei que poderia ter um pouco mais de tempo no último ponto.',
    },
  },
  {
    code: 'VJ-DEMO14',
    traveler: 'thiago',
    kind: 'experience',
    experience: 'ilhas-do-rio-parana',
    date: '2026-03-07',
    time: '09:30',
    participants: 3,
    method: 'demo_card',
    review: {
      rating: 5,
      title: 'Rio Paraná de outro jeito',
      comment:
        'Levei meus pais e foi o melhor dia da viagem. O barqueiro conhece cada ilha, paramos numa prainha de areia branca para banho e vimos martim-pescador de perto. Leve protetor solar e chapéu, porque o sol no rio é forte.',
      partnerReply: 'Thiago, mande um abraço para seus pais! Esperamos vocês na época da piracema.',
    },
  },
  {
    code: 'VJ-DEMO15',
    traveler: 'thiago',
    kind: 'experience',
    experience: 'carneiro-no-buraco',
    date: '2026-05-23',
    time: '12:00',
    participants: 4,
    method: 'demo_boleto',
    review: {
      rating: 4,
      title: 'Vale a espera do carneiro',
      comment:
        'A abertura do buraco é um espetáculo à parte e a carne sai desmanchando. O ambiente estava bem cheio no sábado e a fila do buffet demorou, mas a comida e a simpatia da equipe fazem a gente voltar.',
    },
  },
  {
    code: 'VJ-DEMO16',
    traveler: 'thiago',
    kind: 'lodging',
    stay: 'resort-das-ilhotas',
    room: 'Familiar',
    checkIn: '2026-10-10',
    checkOut: '2026-10-13',
    guests: 4,
    method: 'demo_card',
    review: {
      rating: 4,
      title: 'Feriado em família na represa',
      comment:
        'Quarto Familiar espaçoso, com varanda de frente para a água. As crianças passaram o dia no caiaque e na piscina. O restaurante é bom, porém um pouco caro para jantar todos os dias; vale levar lanches para a tarde.',
    },
  },
  {
    code: 'VJ-DEMO17',
    traveler: 'fernanda',
    kind: 'lodging',
    stay: 'sobrado-da-baia',
    room: 'Casa inteira',
    checkIn: '2026-01-24',
    checkOut: '2026-01-27',
    guests: 6,
    method: 'demo_pix',
    review: {
      rating: 5,
      title: 'Casarão com vista para a baía',
      comment:
        'Juntamos as amigas da faculdade e o sobrado acomodou todo mundo com folga. Cozinha completa, rede na sacada e a baía de Antonina logo ali. Fomos a pé até a feira e voltamos com bala de banana para a semana inteira.',
      partnerReply: 'Que alegria receber a turma, Fernanda! A rede da sacada está esperando vocês.',
    },
  },
  {
    code: 'VJ-DEMO18',
    traveler: 'fernanda',
    kind: 'experience',
    experience: 'mesa-de-curitiba',
    date: '2026-06-27',
    time: '19:00',
    participants: 2,
    method: 'demo_card',
    review: {
      rating: 5,
      title: 'Curitiba no prato',
      comment:
        'Degustação muito bem pensada, do pinhão ao barreado, com explicação sobre a origem de cada prato. A cozinheira é uma simpatia e ainda passou receitas para fazer em casa. Grupo pequeno, então dá para conversar à vontade.',
    },
  },
  {
    code: 'VJ-DEMO19',
    traveler: 'fernanda',
    kind: 'experience',
    experience: 'canion-guartela-a-pe',
    date: '2026-10-17',
    time: '08:00',
    participants: 2,
    method: 'demo_pix',
    review: {
      rating: 3,
      title: 'Paisagem linda, organização a melhorar',
      comment:
        'O cânion é impressionante e o guia sabe muito sobre as pinturas rupestres. Porém a saída atrasou quase uma hora e o grupo estava maior do que o combinado. Recomendo, mas confirme o horário na véspera.',
      partnerReply: 'Fernanda, pedimos desculpas pelo atraso. Revisamos a escala dos guias para os sábados.',
    },
  },
  {
    code: 'VJ-DEMO20',
    traveler: 'lucas',
    kind: 'lodging',
    stay: 'casa-do-quintal',
    room: 'Casa inteira',
    checkIn: '2026-04-03',
    checkOut: '2026-04-06',
    guests: 5,
    method: 'demo_card',
    review: {
      rating: 4,
      title: 'Quintal grande e churrasqueira',
      comment:
        'Casa confortável para a família, com quintal gramado e churrasqueira coberta. Fica perto das vinícolas de Colombo e do circuito italiano. Só faltaram algumas panelas maiores na cozinha para o tamanho do grupo.',
    },
  },
  {
    code: 'VJ-DEMO21',
    traveler: 'lucas',
    kind: 'experience',
    experience: 'rafting-no-iguacu',
    date: '2026-08-08',
    time: '11:00',
    participants: 2,
    method: 'demo_pix',
    review: {
      rating: 5,
      title: 'Corredeiras com vista para as quedas',
      comment:
        'Moro a duas horas de Foz e nunca tinha feito o rafting. Equipe muito profissional, equipamento novo e fotos incluídas no final. Ver as cataratas de baixo, dentro do bote, é uma sensação que não dá para explicar.',
    },
  },
  {
    code: 'VJ-DEMO22',
    traveler: 'lucas',
    kind: 'lodging',
    stay: 'resort-beira-lago',
    room: 'Familiar',
    checkIn: '2026-11-14',
    checkOut: '2026-11-16',
    guests: 4,
    method: 'demo_boleto',
    review: {
      rating: 3,
      title: 'Bonito, mas lotado no feriado',
      comment:
        'A estrutura é ótima e o lago é lindo no fim da tarde. Pegamos o feriado da Proclamação e a piscina ficou cheia o tempo todo, com fila no almoço. Fora de feriado deve ser outra experiência; o quarto Familiar era limpo e confortável.',
      partnerReply: 'Lucas, obrigado pela sinceridade. Ampliamos o horário do almoço nos feriados para evitar fila.',
    },
  },
];

function dateTimeAt(isoDate: string, time: string): Date {
  return saoPauloInstant(isoDate, time);
}

function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86_400_000);
}

function minutesAfter(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

type PaymentMethod = 'demo_card' | 'demo_pix' | 'demo_boleto';

interface DemoPayment {
  reservation: Reservation;
  customer: User;
  targetName: string;
  item: Partial<ReservationItem>;
  method: PaymentMethod;
  sequence: string;
  paidAt: Date;
}

async function issueDemoPayment(manager: EntityManager, payment: DemoPayment): Promise<void> {
  const { reservation, customer, targetName, item, method, sequence, paidAt } = payment;
  await manager.getRepository(PaymentTransaction).save(
    manager.getRepository(PaymentTransaction).create({
      reservationId: reservation.id,
      type: 'charge',
      method,
      status: 'approved',
      amountCents: reservation.totalCents,
      reference: `PAY-DEMO${sequence}`,
      cardLastDigits: method === 'demo_card' ? '4242' : null,
      cardBrand: method === 'demo_card' ? 'visa' : null,
      failureReason: null,
      processedAt: paidAt,
    }),
  );
  await manager.getRepository(Receipt).save(
    manager.getRepository(Receipt).create({
      reservationId: reservation.id,
      number: `REC-2026-DEMO${sequence}`,
      issuedAt: paidAt,
      snapshot: {
        reservationCode: reservation.code,
        customer: { name: customer.name, email: customer.email },
        service: targetName,
        kind: reservation.kind,
        checkIn: reservation.checkIn,
        checkOut: reservation.checkOut,
        guests: reservation.guests,
        items: [
          {
            label: item.label,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
            nights: item.nights,
            totalCents: item.lineTotalCents,
          },
        ],
        subtotalCents: reservation.subtotalCents,
        discountCents: reservation.discountCents,
        totalCents: reservation.totalCents,
        cancellationPolicy: reservation.cancellationPolicy,
        payment: { method, reference: `PAY-DEMO${sequence}`, status: 'approved' },
        issuedAt: paidAt.toISOString(),
        notice: 'Comprovante de demonstração, sem valor fiscal.',
      },
    }),
  );
}

const UPCOMING_CODE = 'VJ-DEMO30';
const UPCOMING_STAY = 'pousada-das-cascatas';
const UPCOMING_ROOM = 'Suíte';
const UPCOMING_LEAD_DAYS = 18;
const UPCOMING_NIGHTS = 3;

async function seedUpcomingReservation(manager: EntityManager, users: DemoUsers, listings: ListingsSeedResult): Promise<void> {
  const exists = await manager.getRepository(Reservation).exists({ where: { code: UPCOMING_CODE } });
  if (exists) return;
  const accommodation = listings.accommodationsBySlug.get(UPCOMING_STAY);
  const unit = listings.unitsByKey.get(`${UPCOMING_STAY}:${UPCOMING_ROOM}`);
  if (!accommodation || !unit) throw new Error(`Unknown stay ${UPCOMING_STAY}`);
  const today = saoPauloDate();
  const checkIn = addDays(today, UPCOMING_LEAD_DAYS);
  const checkOut = addDays(checkIn, UPCOMING_NIGHTS);
  const nights = Array.from({ length: UPCOMING_NIGHTS }, (_, offset) => addDays(checkIn, offset));
  const held = await manager
    .createQueryBuilder()
    .update(Availability)
    .set({ reservedUnits: () => 'reserved_units + 1' })
    .where('unit_id = :unitId AND date IN (:...nights)', { unitId: unit.id, nights })
    .andWhere('closed = 0 AND reserved_units + 1 <= total_units')
    .execute();
  if ((held.affected ?? 0) !== UPCOMING_NIGHTS) throw new Error(`No availability for ${UPCOMING_CODE}`);
  const total = unit.basePriceCents * UPCOMING_NIGHTS;
  const createdAt = new Date(Date.now() - 5 * 86_400_000);
  const confirmedAt = minutesAfter(createdAt, 6);
  const reservationRepository = manager.getRepository(Reservation);
  const reservation = await reservationRepository.save(
    reservationRepository.create({
      code: UPCOMING_CODE,
      userId: users.tourist.id,
      kind: 'lodging',
      status: 'confirmed',
      accommodationId: accommodation.id,
      experienceId: null,
      checkIn,
      checkOut,
      nights: UPCOMING_NIGHTS,
      guests: 2,
      subtotalCents: total,
      discountCents: 0,
      totalCents: total,
      couponId: null,
      refundCents: 0,
      cancellationPolicy: accommodation.cancellationPolicy,
      expiresAt: minutesAfter(createdAt, 15),
      confirmedAt,
      completedAt: null,
      idempotencyKey: `seed-${UPCOMING_CODE}`,
      createdAt,
    }),
  );
  const item: Partial<ReservationItem> = {
    unitId: unit.id,
    sessionId: null,
    label: `${unit.name} · ${UPCOMING_NIGHTS} noites`,
    quantity: 1,
    unitPriceCents: unit.basePriceCents,
    nights: UPCOMING_NIGHTS,
    lineTotalCents: total,
  };
  await manager.getRepository(ReservationItem).save(
    manager.getRepository(ReservationItem).create({ ...item, reservationId: reservation.id }),
  );
  await issueDemoPayment(manager, {
    reservation,
    customer: users.tourist,
    targetName: accommodation.name,
    item,
    method: 'demo_card',
    sequence: '30',
    paidAt: confirmedAt,
  });
}

export async function seedHistory(manager: EntityManager, users: DemoUsers, listings: ListingsSeedResult): Promise<void> {
  const launchCoupon = await seedLaunchCoupon(manager);
  for (const [index, past] of pastReservations.entries()) {
    const tourist = past.traveler ? users.travelers[past.traveler] : users.tourist;
    const existing = await manager.getRepository(Reservation).findOne({ where: { code: past.code } });
    if (existing) continue;
    let reservationValues: Partial<Reservation>;
    let itemValues: Partial<ReservationItem>;
    let targetName: string;
    let startsAt: Date;
    let endsAt: Date;
    if (past.kind === 'lodging') {
      const accommodation = listings.accommodationsBySlug.get(past.stay);
      const unit = listings.unitsByKey.get(`${past.stay}:${past.room}`);
      if (!accommodation || !unit) throw new Error(`Unknown stay ${past.stay}`);
      const nights = nightsBetween(past.checkIn, past.checkOut);
      const total = unit.basePriceCents * nights;
      startsAt = dateTimeAt(past.checkIn, accommodation.checkInTime);
      endsAt = dateTimeAt(past.checkOut, accommodation.checkOutTime);
      targetName = accommodation.name;
      reservationValues = {
        kind: 'lodging',
        accommodationId: accommodation.id,
        experienceId: null,
        checkIn: past.checkIn,
        checkOut: past.checkOut,
        nights,
        guests: past.guests,
        subtotalCents: total,
        totalCents: total,
        cancellationPolicy: accommodation.cancellationPolicy,
      };
      itemValues = {
        unitId: unit.id,
        sessionId: null,
        label: `${unit.name} · ${nights} noites`,
        quantity: 1,
        unitPriceCents: unit.basePriceCents,
        nights,
        lineTotalCents: total,
      };
    } else {
      const experience = listings.experiencesBySlug.get(past.experience);
      if (!experience) throw new Error(`Unknown experience ${past.experience}`);
      startsAt = dateTimeAt(past.date, past.time);
      endsAt = minutesAfter(startsAt, experience.durationMinutes);
      const session = await upsertBy(
        manager,
        ExperienceSession,
        { experienceId: experience.id, startsAt },
        { endsAt, capacity: experience.maxCapacity, reservedSeats: past.participants, priceCents: null, status: 'open' },
      );
      const total = experience.pricePerPersonCents * past.participants;
      targetName = experience.name;
      reservationValues = {
        kind: 'experience',
        accommodationId: null,
        experienceId: experience.id,
        checkIn: past.date,
        checkOut: past.date,
        nights: null,
        guests: past.participants,
        subtotalCents: total,
        totalCents: total,
        cancellationPolicy: experience.cancellationPolicy,
      };
      itemValues = {
        sessionId: session.id,
        unitId: null,
        label: `${experience.name} · ${past.time}`,
        quantity: past.participants,
        unitPriceCents: experience.pricePerPersonCents,
        nights: null,
        lineTotalCents: total,
      };
    }
    const withCoupon = launchCouponReservations.has(past.code);
    const subtotalCents = reservationValues.subtotalCents ?? 0;
    const discountCents = withCoupon ? Math.floor((subtotalCents * LAUNCH_COUPON_PERCENT) / 100) : 0;
    reservationValues.totalCents = subtotalCents - discountCents;
    const createdAt = new Date(startsAt.getTime() - 21 * 86_400_000);
    const confirmedAt = minutesAfter(createdAt, 4);
    const completedAt = minutesAfter(endsAt, 60);
    const reservationRepository = manager.getRepository(Reservation);
    const reservation = await reservationRepository.save(
      reservationRepository.create({
        ...reservationValues,
        code: past.code,
        userId: tourist.id,
        status: 'completed',
        discountCents,
        couponId: withCoupon ? launchCoupon.id : null,
        refundCents: 0,
        expiresAt: minutesAfter(createdAt, 15),
        confirmedAt,
        completedAt,
        idempotencyKey: `seed-${past.code}`,
        createdAt,
      }),
    );
    await manager.getRepository(ReservationItem).save(
      manager.getRepository(ReservationItem).create({ ...itemValues, reservationId: reservation.id }),
    );
    await issueDemoPayment(manager, {
      reservation,
      customer: tourist,
      targetName,
      item: itemValues,
      method: past.method,
      sequence: String(index + 1).padStart(2, '0'),
      paidAt: confirmedAt,
    });
    if (past.review) {
      const reviewedAt = minutesAfter(completedAt, 26 * 60);
      await manager.getRepository(Review).save(
        manager.getRepository(Review).create({
          reservationId: reservation.id,
          userId: tourist.id,
          accommodationId: reservation.accommodationId,
          experienceId: reservation.experienceId,
          rating: past.review.rating,
          title: past.review.title,
          comment: past.review.comment,
          status: 'published',
          partnerReply: past.review.partnerReply ?? null,
          partnerRepliedAt: past.review.partnerReply ? minutesAfter(reviewedAt, 18 * 60) : null,
          createdAt: reviewedAt,
        }),
      );
    }
    await manager.getRepository(LoyaltyTransaction).save(
      manager.getRepository(LoyaltyTransaction).create({
        accountId: tourist.id,
        type: 'earn',
        points: Math.floor(reservation.totalCents / 1000),
        reservationId: reservation.id,
        description: `Reserva ${reservation.code} concluída: ${targetName}`,
        createdAt: completedAt,
      }),
    );
  }
  const launchUses = await manager.getRepository(Reservation).count({ where: { couponId: launchCoupon.id } });
  await manager.getRepository(Coupon).update({ id: launchCoupon.id }, { usedCount: launchUses });
  await seedUpcomingReservation(manager, users, listings);
}

export async function refreshListingAggregates(manager: EntityManager): Promise<void> {
  await manager.query(`
    UPDATE "accommodation" SET
      "rating_avg" = COALESCE((SELECT ROUND(AVG("rating"), 2) FROM "review" WHERE "review"."accommodation_id" = "accommodation"."id" AND "review"."status" = 'published'), 0),
      "rating_count" = (SELECT COUNT(*) FROM "review" WHERE "review"."accommodation_id" = "accommodation"."id" AND "review"."status" = 'published'),
      "booking_count" = (SELECT COUNT(*) FROM "reservation" WHERE "reservation"."accommodation_id" = "accommodation"."id" AND "reservation"."status" IN ('confirmed', 'completed')),
      "min_price_cents" = (SELECT MIN("base_price_cents") FROM "accommodation_unit" WHERE "accommodation_unit"."accommodation_id" = "accommodation"."id" AND "accommodation_unit"."active" = 1)
  `);
  await manager.query(`
    UPDATE "experience" SET
      "rating_avg" = COALESCE((SELECT ROUND(AVG("rating"), 2) FROM "review" WHERE "review"."experience_id" = "experience"."id" AND "review"."status" = 'published'), 0),
      "rating_count" = (SELECT COUNT(*) FROM "review" WHERE "review"."experience_id" = "experience"."id" AND "review"."status" = 'published'),
      "booking_count" = (SELECT COUNT(*) FROM "reservation" WHERE "reservation"."experience_id" = "experience"."id" AND "reservation"."status" IN ('confirmed', 'completed'))
  `);
}
