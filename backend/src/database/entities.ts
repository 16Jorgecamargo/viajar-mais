import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { EmailVerificationCode } from '../modules/auth/entities/email-verification-code.entity';
import { PasswordResetToken } from '../modules/auth/entities/password-reset-token.entity';
import { Permission } from '../modules/auth/entities/permission.entity';
import { RefreshToken } from '../modules/auth/entities/refresh-token.entity';
import { Role } from '../modules/auth/entities/role.entity';
import { Amenity } from '../modules/catalog/entities/amenity.entity';
import { Category } from '../modules/catalog/entities/category.entity';
import { Article } from '../modules/content/entities/article.entity';
import { NewsletterSubscription } from '../modules/content/entities/newsletter-subscription.entity';
import { Promotion } from '../modules/content/entities/promotion.entity';
import { ExperiencePhoto } from '../modules/experiences/entities/experience-photo.entity';
import { ExperienceSession } from '../modules/experiences/entities/experience-session.entity';
import { Experience } from '../modules/experiences/entities/experience.entity';
import { Favorite } from '../modules/favorites/entities/favorite.entity';
import { DestinationPhoto } from '../modules/geo/entities/destination-photo.entity';
import { Destination } from '../modules/geo/entities/destination.entity';
import { PointOfInterest } from '../modules/geo/entities/point-of-interest.entity';
import { Region } from '../modules/geo/entities/region.entity';
import { ItineraryDay } from '../modules/itineraries/entities/itinerary-day.entity';
import { ItineraryItem } from '../modules/itineraries/entities/itinerary-item.entity';
import { TravelItinerary } from '../modules/itineraries/entities/travel-itinerary.entity';
import { AccommodationPhoto } from '../modules/lodging/entities/accommodation-photo.entity';
import { AccommodationUnit } from '../modules/lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../modules/lodging/entities/accommodation.entity';
import { Availability } from '../modules/lodging/entities/availability.entity';
import { Benefit } from '../modules/loyalty/entities/benefit.entity';
import { Coupon } from '../modules/loyalty/entities/coupon.entity';
import { LoyaltyAccount } from '../modules/loyalty/entities/loyalty-account.entity';
import { LoyaltyTransaction } from '../modules/loyalty/entities/loyalty-transaction.entity';
import { Notification } from '../modules/notifications/entities/notification.entity';
import { PartnerProfile } from '../modules/partners/entities/partner-profile.entity';
import { PaymentTransaction } from '../modules/payments/entities/payment-transaction.entity';
import { SavedCard } from '../modules/payments/entities/saved-card.entity';
import { Receipt } from '../modules/payments/entities/receipt.entity';
import { ReservationItem } from '../modules/reservations/entities/reservation-item.entity';
import { Reservation } from '../modules/reservations/entities/reservation.entity';
import { ReviewReport } from '../modules/reviews/entities/review-report.entity';
import { Review } from '../modules/reviews/entities/review.entity';
import { UserInterest } from '../modules/users/entities/user-interest.entity';
import { UserProfile } from '../modules/users/entities/user-profile.entity';
import { User } from '../modules/users/entities/user.entity';

export const entities = [
  User,
  UserProfile,
  UserInterest,
  Role,
  Permission,
  RefreshToken,
  PasswordResetToken,
  EmailVerificationCode,
  PartnerProfile,
  Region,
  Destination,
  PointOfInterest,
  DestinationPhoto,
  Category,
  Amenity,
  Accommodation,
  AccommodationPhoto,
  AccommodationUnit,
  Availability,
  Experience,
  ExperiencePhoto,
  ExperienceSession,
  Reservation,
  ReservationItem,
  PaymentTransaction,
  Receipt,
  SavedCard,
  Coupon,
  LoyaltyAccount,
  LoyaltyTransaction,
  Benefit,
  Review,
  ReviewReport,
  Favorite,
  TravelItinerary,
  ItineraryDay,
  ItineraryItem,
  Notification,
  Article,
  NewsletterSubscription,
  Promotion,
  AuditLog,
];
