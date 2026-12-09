import { Module } from '@nestjs/common';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { ReceiptIssuer } from '../payments/receipt-issuer';
import { AdminReservationsController } from './admin-reservations.controller';
import { PartnerReservationsController } from './partner-reservations.controller';
import { ReservationsController } from './reservations.controller';
import { ReservationsJobs } from './reservations.jobs';
import { ReservationsRepository } from './reservations.repository';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [LoyaltyModule],
  controllers: [ReservationsController, PartnerReservationsController, AdminReservationsController],
  providers: [ReservationsRepository, ReservationsService, ReservationsJobs, ReceiptIssuer],
  exports: [ReservationsService, ReservationsRepository, ReceiptIssuer],
})
export class ReservationsModule {}
