import { HttpStatus, Injectable } from '@nestjs/common';
import {
  BenefitInput,
  BenefitUpdateInput,
  BenefitView,
  CouponInput,
  CouponListQuery,
  CouponUpdateInput,
  CouponView,
  DiscountType,
  LoyaltyAccountView,
  LoyaltyTransactionType,
  LoyaltyTransactionView,
  Paginated,
  RedeemBenefitResult,
} from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { mapPage } from '../../common/pagination/paginate';
import { NotificationsService } from '../notifications/notifications.service';
import { randomCode } from '../reservations/reservation-rules';
import { requiredIso, secureRandom, toIso } from '../reservations/view-helpers';
import { Benefit } from './entities/benefit.entity';
import { Coupon } from './entities/coupon.entity';
import { LoyaltyAccount } from './entities/loyalty-account.entity';
import { LoyaltyTransaction } from './entities/loyalty-transaction.entity';
import { accountProgress, BENEFIT_COUPON_VALID_DAYS, pointsForPaid, tierFor } from './loyalty-rules';
import { LoyaltyRepository } from './loyalty.repository';

export interface EarnInput {
  userId: string;
  reservationId: string;
  reservationCode: string;
  paidCents: number;
  listingName: string;
}

export function toBenefitView(benefit: Benefit): BenefitView {
  return {
    id: benefit.id,
    name: benefit.name,
    description: benefit.description,
    costPoints: benefit.costPoints,
    discountType: benefit.discountType as DiscountType,
    discountValue: benefit.discountValue,
    active: Boolean(benefit.active),
  };
}

export function toCouponView(coupon: Coupon): CouponView {
  return {
    id: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType as DiscountType,
    discountValue: coupon.discountValue,
    minTotalCents: coupon.minTotalCents,
    validFrom: toIso(coupon.validFrom),
    validUntil: toIso(coupon.validUntil),
    maxUses: coupon.maxUses,
    usedCount: coupon.usedCount,
    userId: coupon.userId,
    active: Boolean(coupon.active),
    createdAt: requiredIso(coupon.createdAt),
  };
}

export function toLoyaltyTransactionView(entry: LoyaltyTransaction): LoyaltyTransactionView {
  return {
    id: entry.id,
    type: entry.type as LoyaltyTransactionType,
    points: entry.points,
    description: entry.description,
    reservationCode: entry.reservation?.code ?? null,
    benefitName: entry.benefit?.name ?? null,
    couponCode: entry.coupon?.code ?? null,
    createdAt: requiredIso(entry.createdAt),
  };
}

function toAccountView(account: LoyaltyAccount): LoyaltyAccountView {
  return accountProgress(account.balance, account.lifetimePoints);
}

@Injectable()
export class LoyaltyService {
  constructor(
    private readonly loyaltyRepository: LoyaltyRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async account(userId: string): Promise<LoyaltyAccountView> {
    const account = await this.loyaltyRepository.findAccount(userId);
    return account ? toAccountView(account) : accountProgress(0, 0);
  }

  async transactions(
    userId: string,
    type: LoyaltyTransactionType | undefined,
    page: number,
    pageSize: number,
  ): Promise<Paginated<LoyaltyTransactionView>> {
    return mapPage(await this.loyaltyRepository.listTransactions(userId, type, page, pageSize), toLoyaltyTransactionView);
  }

  async activeBenefits(): Promise<BenefitView[]> {
    return (await this.loyaltyRepository.listActiveBenefits()).map(toBenefitView);
  }

  async myCoupons(userId: string): Promise<CouponView[]> {
    return (await this.loyaltyRepository.listUserCoupons(userId)).map(toCouponView);
  }

  async earnForReservation(input: EarnInput, manager: EntityManager): Promise<number> {
    const points = pointsForPaid(input.paidCents);
    if (points <= 0) return 0;
    const existing = await this.loyaltyRepository.findReservationTransaction(input.reservationId, 'earn', manager);
    if (existing) return 0;
    const account = await this.loyaltyRepository.ensureAccount(input.userId, manager);
    account.balance += points;
    account.lifetimePoints += points;
    account.tier = tierFor(account.lifetimePoints);
    await this.loyaltyRepository.saveAccount(account, manager);
    await this.loyaltyRepository.createTransaction(
      {
        accountId: input.userId,
        type: 'earn',
        points,
        reservationId: input.reservationId,
        description: `Reserva ${input.reservationCode} concluída: ${input.listingName}`,
      },
      manager,
    );
    await this.notificationsService.notify(
      input.userId,
      {
        type: 'loyalty_points',
        title: 'Você ganhou pontos Viajar+',
        body: `A reserva ${input.reservationCode} rendeu ${points} pontos. Seu saldo agora é de ${account.balance} pontos.`,
        link: '/conta/fidelidade',
      },
      manager,
    );
    return points;
  }

  async reverseForReservation(reservationId: string, reservationCode: string, manager: EntityManager): Promise<number> {
    const earned = await this.loyaltyRepository.findReservationTransaction(reservationId, 'earn', manager);
    if (!earned) return 0;
    const reversed = await this.loyaltyRepository.findReservationTransaction(reservationId, 'reverse', manager);
    if (reversed) return 0;
    const account = await this.loyaltyRepository.ensureAccount(earned.accountId, manager);
    const points = Math.min(earned.points, account.balance);
    if (points <= 0) return 0;
    account.balance -= points;
    account.lifetimePoints = Math.max(0, account.lifetimePoints - points);
    account.tier = tierFor(account.lifetimePoints);
    await this.loyaltyRepository.saveAccount(account, manager);
    await this.loyaltyRepository.createTransaction(
      {
        accountId: earned.accountId,
        type: 'reverse',
        points,
        reservationId,
        description: `Estorno de pontos da reserva ${reservationCode}`,
      },
      manager,
    );
    return points;
  }

  async redeem(userId: string, benefitId: string): Promise<RedeemBenefitResult> {
    return this.loyaltyRepository.transaction(async (manager) => {
      const benefit = await this.loyaltyRepository.findBenefit(benefitId, manager);
      if (!benefit || !benefit.active) throw notFound('Benefício não encontrado.');
      const account = await this.loyaltyRepository.ensureAccount(userId, manager);
      if (account.balance < benefit.costPoints) {
        throw new DomainException(
          'INSUFFICIENT_POINTS',
          `Você precisa de ${benefit.costPoints} pontos para este benefício e tem ${account.balance}.`,
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      const now = new Date();
      const coupon = await this.loyaltyRepository.saveCoupon(
        {
          code: await this.uniqueBenefitCode(manager),
          description: `Benefício de fidelidade: ${benefit.name}`,
          discountType: benefit.discountType,
          discountValue: benefit.discountValue,
          minTotalCents: 0,
          validFrom: now,
          validUntil: new Date(now.getTime() + BENEFIT_COUPON_VALID_DAYS * 86_400_000),
          maxUses: 1,
          usedCount: 0,
          userId,
          active: true,
        },
        manager,
      );
      account.balance -= benefit.costPoints;
      await this.loyaltyRepository.saveAccount(account, manager);
      const transaction = await this.loyaltyRepository.createTransaction(
        {
          accountId: userId,
          type: 'redeem',
          points: benefit.costPoints,
          benefitId: benefit.id,
          couponId: coupon.id,
          description: `Resgate do benefício ${benefit.name}`,
        },
        manager,
      );
      await this.notificationsService.notify(
        userId,
        {
          type: 'benefit_redeemed',
          title: 'Benefício resgatado',
          body: `Use o cupom ${coupon.code} em uma próxima reserva. Ele vale por ${BENEFIT_COUPON_VALID_DAYS} dias.`,
          link: '/conta/fidelidade',
        },
        manager,
      );
      return {
        coupon: toCouponView(coupon),
        account: toAccountView(account),
        transaction: toLoyaltyTransactionView(transaction),
      };
    });
  }

  async adminListBenefits(active: boolean | undefined, page: number, pageSize: number): Promise<Paginated<BenefitView>> {
    return mapPage(await this.loyaltyRepository.listBenefits(active, page, pageSize), toBenefitView);
  }

  async createBenefit(input: BenefitInput): Promise<BenefitView> {
    if (await this.loyaltyRepository.benefitNameTaken(input.name)) throw this.benefitNameConflict();
    return toBenefitView(await this.loyaltyRepository.transaction((manager) => this.loyaltyRepository.saveBenefit(input, manager)));
  }

  async updateBenefit(id: string, input: BenefitUpdateInput): Promise<BenefitView> {
    const benefit = await this.loyaltyRepository.findBenefit(id);
    if (!benefit) throw notFound('Benefício não encontrado.');
    if (input.name && (await this.loyaltyRepository.benefitNameTaken(input.name, id))) throw this.benefitNameConflict();
    const merged = { ...benefit, ...input };
    if (merged.discountType === 'percent' && merged.discountValue > 100) {
      throw new DomainException('VALIDATION_FAILED', 'Desconto percentual vai até 100%.', HttpStatus.BAD_REQUEST);
    }
    return toBenefitView(await this.loyaltyRepository.transaction((manager) => this.loyaltyRepository.saveBenefit(merged, manager)));
  }

  async deactivateBenefit(id: string): Promise<BenefitView> {
    return this.updateBenefit(id, { active: false });
  }

  async adminListCoupons(query: CouponListQuery): Promise<Paginated<CouponView>> {
    return mapPage(
      await this.loyaltyRepository.listCoupons({ active: query.active, code: query.code }, query.page, query.pageSize),
      toCouponView,
    );
  }

  async createCoupon(input: CouponInput): Promise<CouponView> {
    if (await this.loyaltyRepository.couponCodeTaken(input.code)) throw this.couponCodeConflict();
    const saved = await this.loyaltyRepository.transaction((manager) =>
      this.loyaltyRepository.saveCoupon(
        {
          ...input,
          validFrom: input.validFrom ? new Date(input.validFrom) : null,
          validUntil: input.validUntil ? new Date(input.validUntil) : null,
          usedCount: 0,
          userId: null,
        },
        manager,
      ),
    );
    return toCouponView(saved);
  }

  async updateCoupon(id: string, input: CouponUpdateInput): Promise<CouponView> {
    const coupon = await this.loyaltyRepository.findCoupon(id);
    if (!coupon) throw notFound('Cupom não encontrado.');
    if (input.code && (await this.loyaltyRepository.couponCodeTaken(input.code, id))) throw this.couponCodeConflict();
    const merged: Coupon = {
      ...coupon,
      ...input,
      validFrom: input.validFrom === undefined ? coupon.validFrom : input.validFrom ? new Date(input.validFrom) : null,
      validUntil: input.validUntil === undefined ? coupon.validUntil : input.validUntil ? new Date(input.validUntil) : null,
    };
    if (merged.discountType === 'percent' && merged.discountValue > 100) {
      throw new DomainException('VALIDATION_FAILED', 'Desconto percentual vai até 100%.', HttpStatus.BAD_REQUEST);
    }
    if (merged.validFrom && merged.validUntil && new Date(merged.validUntil) <= new Date(merged.validFrom)) {
      throw new DomainException('VALIDATION_FAILED', 'O fim da validade precisa ser depois do início.', HttpStatus.BAD_REQUEST);
    }
    if (merged.maxUses !== null && merged.maxUses < merged.usedCount) {
      throw new DomainException(
        'VALIDATION_FAILED',
        `O limite de usos não pode ser menor que os ${merged.usedCount} usos já registrados.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    return toCouponView(await this.loyaltyRepository.transaction((manager) => this.loyaltyRepository.saveCoupon(merged, manager)));
  }

  async deactivateCoupon(id: string): Promise<CouponView> {
    return this.updateCoupon(id, { active: false });
  }

  private async uniqueBenefitCode(manager: EntityManager): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const code = `VJ-BEN-${randomCode(4, secureRandom)}`;
      if (!(await this.loyaltyRepository.couponCodeTaken(code, undefined, manager))) return code;
    }
    throw new DomainException('CONFLICT', 'Não foi possível gerar o cupom agora. Tente de novo.', HttpStatus.CONFLICT);
  }

  private benefitNameConflict() {
    return new DomainException('CONFLICT', 'Já existe um benefício com este nome.', HttpStatus.CONFLICT);
  }

  private couponCodeConflict() {
    return new DomainException('CONFLICT', 'Já existe um cupom com este código.', HttpStatus.CONFLICT);
  }
}
