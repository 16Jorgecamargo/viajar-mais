import { Module } from '@nestjs/common';
import { AdminLoyaltyController } from './admin-loyalty.controller';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyJobs } from './loyalty.jobs';
import { LoyaltyRepository } from './loyalty.repository';
import { LoyaltyService } from './loyalty.service';

@Module({
  controllers: [LoyaltyController, AdminLoyaltyController],
  providers: [LoyaltyRepository, LoyaltyService, LoyaltyJobs],
  exports: [LoyaltyService, LoyaltyRepository],
})
export class LoyaltyModule {}
