import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { AllExceptionsFilter } from './common/errors/all-exceptions.filter';
import { RolesGuard } from './common/guards/roles.guard';
import { AppConfigModule } from './config/config.module';
import { AppConfigService } from './config/app-config.service';
import { configureZodLocale } from './config/zod-locale';
import { DatabaseModule } from './database/database.module';
import { buildLoggerOptions } from './logger.options';
import { AuditInterceptor } from './modules/audit/audit.interceptor';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { HealthModule } from './modules/health/health.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PartnersModule } from './modules/partners/partners.module';
import { UsersModule } from './modules/users/users.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ReservationsModule } from './modules/reservations/reservations.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { ItinerariesModule } from './modules/itineraries/itineraries.module';
import { RecommendationsModule } from './modules/recommendations/recommendations.module';
import { ContentModule } from './modules/content/content.module';
import { AdminModule } from './modules/admin/admin.module';
import { PartnerDashboardModule } from './modules/partner-dashboard/partner-dashboard.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ExperiencesModule } from './modules/experiences/experiences.module';
import { GeoModule } from './modules/geo/geo.module';
import { LodgingModule } from './modules/lodging/lodging.module';
import { MediaModule } from './modules/media/media.module';
import { SearchModule } from './modules/search/search.module';

configureZodLocale();

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRootAsync({ inject: [AppConfigService], useFactory: buildLoggerOptions }),
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }] }),
    DatabaseModule,
    AuditModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    PartnersModule,
    HealthModule,
    ScheduleModule.forRoot(),
    LoyaltyModule,
    ReservationsModule,
    PaymentsModule,
    ReviewsModule,
    FavoritesModule,
    ItinerariesModule,
    RecommendationsModule,
    ContentModule,
    AdminModule,
    PartnerDashboardModule,
    MediaModule,
    CatalogModule,
    LodgingModule,
    ExperiencesModule,
    GeoModule,
    SearchModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_INTERCEPTOR, useExisting: AuditInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
