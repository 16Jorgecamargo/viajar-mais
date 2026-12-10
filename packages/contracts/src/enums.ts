export const roleCodes = ['tourist', 'lodging_owner', 'experience_provider', 'admin'] as const;
export type RoleCode = (typeof roleCodes)[number];

export const userStatuses = ['active', 'suspended'] as const;
export type UserStatus = (typeof userStatuses)[number];

export const partnerKinds = ['lodging', 'experience'] as const;
export type PartnerKind = (typeof partnerKinds)[number];

export const partnerStatuses = ['pending', 'approved', 'rejected', 'suspended'] as const;
export type PartnerStatus = (typeof partnerStatuses)[number];

export const categoryScopes = ['destination', 'accommodation', 'experience'] as const;
export type CategoryScope = (typeof categoryScopes)[number];

export const destinationStatuses = ['draft', 'published'] as const;
export type DestinationStatus = (typeof destinationStatuses)[number];

export const listingStatuses = ['draft', 'pending_review', 'published', 'rejected', 'suspended'] as const;
export type ListingStatus = (typeof listingStatuses)[number];

export const cancellationPolicies = ['flexible', 'moderate', 'strict'] as const;
export type CancellationPolicy = (typeof cancellationPolicies)[number];

export const sessionStatuses = ['open', 'cancelled'] as const;
export type SessionStatus = (typeof sessionStatuses)[number];

export const reservationKinds = ['lodging', 'experience'] as const;
export type ReservationKind = (typeof reservationKinds)[number];

export const reservationStatuses = ['pending_payment', 'confirmed', 'completed', 'cancelled'] as const;
export type ReservationStatus = (typeof reservationStatuses)[number];

export const paymentTypes = ['charge', 'refund'] as const;
export type PaymentType = (typeof paymentTypes)[number];

export const paymentMethods = ['demo_card', 'demo_pix', 'demo_boleto'] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const paymentStatuses = ['approved', 'declined', 'refunded'] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const cardBrands = ['visa', 'mastercard', 'amex', 'elo', 'hipercard', 'other'] as const;
export type CardBrand = (typeof cardBrands)[number];

export const discountTypes = ['percent', 'fixed'] as const;
export type DiscountType = (typeof discountTypes)[number];

export const reviewStatuses = ['published', 'hidden'] as const;
export type ReviewStatus = (typeof reviewStatuses)[number];

export const reportStatuses = ['open', 'resolved', 'dismissed'] as const;
export type ReportStatus = (typeof reportStatuses)[number];

export const itineraryVisibilities = ['private', 'public'] as const;
export type ItineraryVisibility = (typeof itineraryVisibilities)[number];

export const itineraryItemKinds = ['accommodation', 'experience', 'note'] as const;
export type ItineraryItemKind = (typeof itineraryItemKinds)[number];

export const loyaltyTiers = ['semente', 'pinhao', 'araucaria'] as const;
export type LoyaltyTier = (typeof loyaltyTiers)[number];

export const loyaltyTransactionTypes = ['earn', 'redeem', 'reverse', 'expire'] as const;
export type LoyaltyTransactionType = (typeof loyaltyTransactionTypes)[number];

export const seasons = ['summer', 'autumn', 'winter', 'spring'] as const;
export type Season = (typeof seasons)[number];

export const articleStatuses = ['draft', 'published'] as const;
export type ArticleStatus = (typeof articleStatuses)[number];

export const notificationTypes = [
  'reservation_created',
  'reservation_confirmed',
  'payment_declined',
  'reservation_cancelled',
  'reservation_changed',
  'reservation_completed',
  'reservation_expired',
  'review_received',
  'review_reported',
  'partner_approved',
  'partner_rejected',
  'listing_approved',
  'listing_rejected',
  'loyalty_points',
  'benefit_redeemed',
  'system',
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const favoriteTargets = ['accommodation', 'experience'] as const;
export type FavoriteTarget = (typeof favoriteTargets)[number];

export const searchSorts = ['relevance', 'price_asc', 'price_desc', 'rating', 'popularity'] as const;
export type SearchSort = (typeof searchSorts)[number];
