import { Module } from '@nestjs/common';
import { ListingCardsReader } from '../favorites/listing-cards.reader';
import { ItinerariesController } from './itineraries.controller';
import { ItinerariesRepository } from './itineraries.repository';
import { ItinerariesService } from './itineraries.service';

@Module({
  controllers: [ItinerariesController],
  providers: [ItinerariesRepository, ItinerariesService, ListingCardsReader],
})
export class ItinerariesModule {}
