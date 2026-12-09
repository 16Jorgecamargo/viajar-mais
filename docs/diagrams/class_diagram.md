# Diagrama de classes de domínio

Classes derivadas das entidades TypeORM reais (`backend/src/modules/*/entities`). Os atributos listados são os principais; a lista completa de colunas está em [logical_model.md](logical_model.md). Valores monetários são inteiros em centavos. Os enums são `varchar` com `CHECK` no banco e vêm de `packages/contracts/src/enums.ts`.

O MER (entidade-relacionamento) está em [../architecture/04_data_model.md](../architecture/04_data_model.md).

## Identidade, parceiros e acesso

```mermaid
classDiagram
  class User {
    +id: string
    +email: string
    +name: string
    +phone: string
    +status: active|suspended
    +pushTopic: string
    +lastLoginAt: Date
    +deletedAt: Date
  }
  class UserProfile {
    +avatarUrl: string
    +bio: string
    +city: string
    +birthDate: string
    +marketingOptIn: boolean
    +acceptedTermsAt: Date
  }
  class Role {
    +code: tourist|lodging_owner|experience_provider|admin
    +name: string
  }
  class Permission {
    +code: string
    +description: string
  }
  class PartnerProfile {
    +id: string
    +kind: lodging|experience
    +tradeName: string
    +document: string
    +status: pending|approved|rejected|suspended
    +reviewedAt: Date
    +rejectionReason: string
  }
  class RefreshToken {
    +familyId: string
    +tokenHash: string
    +expiresAt: Date
    +revokedAt: Date
  }
  class PasswordResetToken {
    +tokenHash: string
    +expiresAt: Date
    +usedAt: Date
  }
  class AuditLog {
    +action: string
    +entity: string
    +entityId: string
    +payload: json
    +ip: string
  }
  User "1" -- "1" UserProfile
  User "*" -- "*" Role
  Role "*" -- "*" Permission
  User "1" -- "0..1" PartnerProfile : solicita
  User "1" -- "*" RefreshToken
  User "1" -- "*" PasswordResetToken
  User "1" -- "*" AuditLog : executa
```

## Geografia, catálogo e anúncios

```mermaid
classDiagram
  class Region {
    +code: string
    +name: string
    +color: string
  }
  class Destination {
    +slug: string
    +name: string
    +municipality: string
    +state: string
    +isFeatured: boolean
    +status: draft|published
  }
  class PointOfInterest {
    +name: string
    +kind: string
  }
  class Category {
    +scope: destination|accommodation|experience
    +slug: string
    +name: string
  }
  class Amenity {
    +slug: string
    +name: string
  }
  class Accommodation {
    +slug: string
    +name: string
    +address: string
    +checkInTime: string
    +checkOutTime: string
    +cancellationPolicy: flexible|moderate|strict
    +status: draft|pending_review|published|rejected|suspended
    +ratingAvg: number
    +ratingCount: number
    +bookingCount: number
    +minPriceCents: number
  }
  class AccommodationUnit {
    +name: string
    +capacity: number
    +bedSetup: string
    +basePriceCents: number
    +quantity: number
    +active: boolean
  }
  class Availability {
    +date: string
    +totalUnits: number
    +reservedUnits: number
    +priceCents: number
    +closed: boolean
  }
  class Experience {
    +slug: string
    +name: string
    +meetingPoint: string
    +durationMinutes: number
    +pricePerPersonCents: number
    +maxCapacity: number
    +cancellationPolicy: string
    +status: string
    +ratingAvg: number
  }
  class ExperienceSession {
    +startsAt: Date
    +endsAt: Date
    +capacity: number
    +reservedSeats: number
    +priceCents: number
    +status: open|cancelled
  }
  class Photo {
    +url: string
    +alt: string
    +sortOrder: number
  }
  Region "1" -- "*" Destination
  Destination "1" -- "*" PointOfInterest
  Category "1" -- "*" Destination
  PartnerProfile "1" -- "*" Accommodation : administra
  PartnerProfile "1" -- "*" Experience : oferece
  Destination "1" -- "*" Accommodation
  Destination "1" -- "*" Experience
  Category "1" -- "*" Accommodation
  Category "1" -- "*" Experience
  Accommodation "*" -- "*" Amenity
  Accommodation "1" *-- "*" AccommodationUnit
  AccommodationUnit "1" *-- "*" Availability
  Experience "1" *-- "*" ExperienceSession
  Destination "1" *-- "*" Photo
  Accommodation "1" *-- "*" Photo
  Experience "1" *-- "*" Photo
```

`Photo` representa as três tabelas `destination_photo`, `accommodation_photo` e `experience_photo`.

## Reservas, pagamentos e fidelidade

```mermaid
classDiagram
  class Reservation {
    +code: string
    +kind: lodging|experience
    +status: pending_payment|confirmed|completed|cancelled
    +checkIn: string
    +checkOut: string
    +nights: number
    +guests: number
    +subtotalCents: number
    +discountCents: number
    +totalCents: number
    +cancellationPolicy: string
    +refundCents: number
    +expiresAt: Date
    +idempotencyKey: string
    +confirmedAt: Date
    +completedAt: Date
    +cancelledAt: Date
  }
  class ReservationItem {
    +label: string
    +quantity: number
    +unitPriceCents: number
    +nights: number
    +lineTotalCents: number
  }
  class PaymentTransaction {
    +type: charge|refund
    +method: demo_card|demo_pix|demo_boleto
    +status: approved|declined|refunded
    +amountCents: number
    +reference: string
    +cardLastDigits: string
    +failureReason: string
  }
  class Receipt {
    +number: string
    +issuedAt: Date
    +snapshot: json
  }
  class Coupon {
    +code: string
    +discountType: percent|fixed
    +discountValue: number
    +minTotalCents: number
    +maxUses: number
    +usedCount: number
    +active: boolean
  }
  class LoyaltyAccount {
    +balance: number
    +lifetimePoints: number
    +tier: semente|pinhao|araucaria
  }
  class LoyaltyTransaction {
    +type: earn|redeem|reverse
    +points: number
    +description: string
  }
  class Benefit {
    +name: string
    +costPoints: number
    +discountType: string
    +discountValue: number
    +active: boolean
  }
  User "1" -- "*" Reservation : contrata
  Reservation "1" *-- "1..*" ReservationItem
  AccommodationUnit "1" -- "*" ReservationItem
  ExperienceSession "1" -- "*" ReservationItem
  Reservation "1" -- "*" PaymentTransaction
  Reservation "1" -- "0..1" Receipt
  Coupon "0..1" -- "*" Reservation
  User "1" -- "1" LoyaltyAccount
  LoyaltyAccount "1" -- "*" LoyaltyTransaction
  Benefit "0..1" -- "*" LoyaltyTransaction
  Coupon "0..1" -- "*" LoyaltyTransaction
  Reservation "0..1" -- "*" LoyaltyTransaction
```

## Engajamento, planejamento e conteúdo

```mermaid
classDiagram
  class Review {
    +rating: number
    +title: string
    +comment: string
    +status: published|hidden
    +partnerReply: string
  }
  class ReviewReport {
    +reason: string
    +status: open|resolved|dismissed
    +resolutionNote: string
  }
  class Favorite {
    +accommodationId: string
    +experienceId: string
  }
  class TravelItinerary {
    +title: string
    +startDate: string
    +endDate: string
    +visibility: private|public
    +slug: string
  }
  class ItineraryDay {
    +dayNumber: number
    +date: string
    +title: string
  }
  class ItineraryItem {
    +position: number
    +kind: accommodation|experience|note
    +startTime: string
    +note: string
  }
  class UserInterest {
    +categoryId: string
  }
  class Notification {
    +type: string
    +title: string
    +body: string
    +link: string
    +readAt: Date
  }
  class Article {
    +slug: string
    +title: string
    +status: string
    +publishedAt: Date
  }
  class NewsletterSubscription {
    +email: string
    +confirmedAt: Date
    +unsubscribedAt: Date
  }
  class Promotion {
    +title: string
    +season: summer|autumn|winter|spring
    +startsAt: Date
    +endsAt: Date
    +active: boolean
  }
  Reservation "1" -- "0..1" Review : gera
  User "1" -- "*" Review
  Accommodation "0..1" -- "*" Review
  Experience "0..1" -- "*" Review
  Review "1" -- "*" ReviewReport
  User "1" -- "*" Favorite
  User "1" -- "*" TravelItinerary
  TravelItinerary "1" *-- "*" ItineraryDay
  ItineraryDay "1" *-- "*" ItineraryItem
  Reservation "0..1" -- "*" ItineraryItem : vincula
  User "1" -- "*" UserInterest
  Category "1" -- "*" UserInterest
  User "1" -- "*" Notification
  User "1" -- "*" Article : escreve
  Coupon "0..1" -- "*" Promotion
```

## Observações de modelagem

- `Favorite`, `Review` e `ItineraryItem` apontam para hospedagem ou experiência com duas chaves estrangeiras opcionais e `CHECK` de exatamente um alvo, em vez de polimorfismo sem integridade.
- `Reservation` e `ReservationItem` guardam preço, rótulo e política no momento da contratação (RN12).
- `Availability` (por data) e `ExperienceSession` (por sessão) são os dois modelos de disponibilidade exigidos pelo Módulo 4.
- O visitante não é uma classe: é a ausência de sessão.
