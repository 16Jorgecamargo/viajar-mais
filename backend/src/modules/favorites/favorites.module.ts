import { Module } from '@nestjs/common';
import { FavoritesController } from './favorites.controller';
import { FavoritesRepository } from './favorites.repository';
import { FavoritesService } from './favorites.service';
import { ListingCardsReader } from './listing-cards.reader';

@Module({
  controllers: [FavoritesController],
  providers: [FavoritesRepository, FavoritesService, ListingCardsReader],
  exports: [ListingCardsReader],
})
export class FavoritesModule {}
