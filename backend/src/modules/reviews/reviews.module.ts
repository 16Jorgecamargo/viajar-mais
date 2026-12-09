import { Module } from '@nestjs/common';
import { AdminReviewsController } from './admin-reviews.controller';
import { PartnerReviewsController } from './partner-reviews.controller';
import { ReviewsController } from './reviews.controller';
import { ReviewsRepository } from './reviews.repository';
import { ReviewsService } from './reviews.service';

@Module({
  controllers: [ReviewsController, PartnerReviewsController, AdminReviewsController],
  providers: [ReviewsRepository, ReviewsService],
})
export class ReviewsModule {}
