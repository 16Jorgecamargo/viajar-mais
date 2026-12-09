import { Module } from '@nestjs/common';
import { ListingCardsReader } from '../favorites/listing-cards.reader';
import { AdminArticlesController } from './admin-articles.controller';
import { AdminPromotionsController } from './admin-promotions.controller';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';
import { ContentRepository } from './content.repository';
import { LandingCache } from './landing.cache';
import { LandingController } from './landing.controller';
import { LandingRepository } from './landing.repository';
import { LandingService } from './landing.service';
import { NewsletterController } from './newsletter.controller';
import { NewsletterService } from './newsletter.service';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';

@Module({
  controllers: [
    ArticlesController,
    AdminArticlesController,
    PromotionsController,
    AdminPromotionsController,
    NewsletterController,
    LandingController,
  ],
  providers: [
    ContentRepository,
    LandingRepository,
    LandingCache,
    ArticlesService,
    PromotionsService,
    NewsletterService,
    LandingService,
    ListingCardsReader,
  ],
  exports: [LandingCache],
})
export class ContentModule {}
