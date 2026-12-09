import { Module } from '@nestjs/common';
import { ListingCardsReader } from '../favorites/listing-cards.reader';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsRepository } from './recommendations.repository';
import { RecommendationsService } from './recommendations.service';

@Module({
  controllers: [RecommendationsController],
  providers: [RecommendationsRepository, RecommendationsService, ListingCardsReader],
})
export class RecommendationsModule {}
