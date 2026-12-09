import { Module } from '@nestjs/common';
import { AdminLoyaltyController } from './admin-loyalty.controller';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyRepository } from './loyalty.repository';
import { LoyaltyService } from './loyalty.service';

@Module({
  controllers: [LoyaltyController, AdminLoyaltyController],
  providers: [LoyaltyRepository, LoyaltyService],
  exports: [LoyaltyService, LoyaltyRepository],
})
export class LoyaltyModule {}
