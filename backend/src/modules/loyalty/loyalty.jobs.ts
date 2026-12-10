import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PinoLogger } from 'nestjs-pino';
import { withWriteLock } from '../../common/database/write-lock';
import { LoyaltyService } from './loyalty.service';

@Injectable()
export class LoyaltyJobs {
  constructor(
    private readonly loyaltyService: LoyaltyService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(LoyaltyJobs.name);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM, { name: 'loyalty-expire-points', timeZone: 'America/Sao_Paulo' })
  async expirePoints(): Promise<void> {
    try {
      const expired = await withWriteLock(() => this.loyaltyService.expireStalePoints());
      if (expired > 0) this.logger.info({ expired }, 'Expired stale loyalty points');
    } catch (error) {
      this.logger.error({ err: error }, 'Failed to expire loyalty points');
    }
  }
}
