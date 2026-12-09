import { LoyaltyAccountView, LoyaltyTier, loyaltyTierThresholds } from '@viajar/contracts';

export const CENTS_PER_POINT = 1000;
export const BENEFIT_COUPON_VALID_DAYS = 90;

export function pointsForPaid(paidCents: number): number {
  return Math.max(0, Math.floor(paidCents / CENTS_PER_POINT));
}

export function tierFor(lifetimePoints: number): LoyaltyTier {
  if (lifetimePoints >= loyaltyTierThresholds.araucaria) return 'araucaria';
  if (lifetimePoints >= loyaltyTierThresholds.pinhao) return 'pinhao';
  return 'semente';
}

export function accountProgress(balance: number, lifetimePoints: number): LoyaltyAccountView {
  const tier = tierFor(lifetimePoints);
  const nextTier: LoyaltyTier | null = tier === 'semente' ? 'pinhao' : tier === 'pinhao' ? 'araucaria' : null;
  if (!nextTier) {
    return { balance, lifetimePoints, tier, nextTier: null, pointsToNextTier: null, progressPercent: 100 };
  }
  const floor = loyaltyTierThresholds[tier];
  const ceiling = loyaltyTierThresholds[nextTier];
  const progressPercent = Math.min(100, Math.floor(((lifetimePoints - floor) * 100) / (ceiling - floor)));
  return { balance, lifetimePoints, tier, nextTier, pointsToNextTier: ceiling - lifetimePoints, progressPercent };
}
