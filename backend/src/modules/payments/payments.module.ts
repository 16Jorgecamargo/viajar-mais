import { Module } from '@nestjs/common';
import { ReservationsModule } from '../reservations/reservations.module';
import { PaymentsController } from './payments.controller';
import { PaymentsRepository } from './payments.repository';
import { PaymentsService } from './payments.service';
import { SavedCardsController } from './saved-cards.controller';
import { SavedCardsService } from './saved-cards.service';

@Module({
  imports: [ReservationsModule],
  controllers: [PaymentsController, SavedCardsController],
  providers: [PaymentsRepository, PaymentsService, SavedCardsService],
})
export class PaymentsModule {}
