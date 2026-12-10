import { LoyaltyAccountView, LoyaltyTier, loyaltyTierMultipliers, loyaltyTierThresholds } from '@viajar/contracts';

export const CENTS_PER_POINT = 1000;
export const BENEFIT_COUPON_VALID_DAYS = 90;

export function pointsForPaid(paidCents: number, tier: LoyaltyTier = 'semente'): number {
  const basePoints = Math.max(0, Math.floor(paidCents / CENTS_PER_POINT));
  return Math.floor(basePoints * loyaltyTierMultipliers[tier]);
}

export function tierFor(lifetimePoints: number): LoyaltyTier {
  if (lifetimePoints >= loyaltyTierThresholds.araucaria) return 'araucaria';
  if (lifetimePoints >= loyaltyTierThresholds.pinhao) return 'pinhao';
  return 'semente';
}

export const POINTS_VALIDITY_MONTHS = 12;

export function pointsExpiryFrom(activityAt: Date): Date {
  const expiry = new Date(activityAt.getTime());
  expiry.setUTCMonth(expiry.getUTCMonth() + POINTS_VALIDITY_MONTHS);
  return expiry;
}

export function pointsExpired(balance: number, pointsExpireAt: Date | null, now: Date): boolean {
  return balance > 0 && pointsExpireAt !== null && pointsExpireAt.getTime() <= now.getTime();
}

export function accountProgress(balance: number, lifetimePoints: number, pointsExpireAt: string | null = null): LoyaltyAccountView {
  const tier = tierFor(lifetimePoints);
  const nextTier: LoyaltyTier | null = tier === 'semente' ? 'pinhao' : tier === 'pinhao' ? 'araucaria' : null;
  const expiry = balance > 0 ? pointsExpireAt : null;
  if (!nextTier) {
    return { balance, lifetimePoints, tier, nextTier: null, pointsToNextTier: null, progressPercent: 100, pointsExpireAt: expiry };
  }
  const floor = loyaltyTierThresholds[tier];
  const ceiling = loyaltyTierThresholds[nextTier];
  const progressPercent = Math.min(100, Math.floor(((lifetimePoints - floor) * 100) / (ceiling - floor)));
  return { balance, lifetimePoints, tier, nextTier, pointsToNextTier: ceiling - lifetimePoints, progressPercent, pointsExpireAt: expiry };
}
