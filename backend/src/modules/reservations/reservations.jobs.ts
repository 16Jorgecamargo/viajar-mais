import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PinoLogger } from 'nestjs-pino';
import { withWriteLock } from '../../common/database/write-lock';
import { ReservationsService } from './reservations.service';

@Injectable()
export class ReservationsJobs implements OnApplicationBootstrap {
  constructor(
    private readonly reservationsService: ReservationsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ReservationsJobs.name);
  }

  onApplicationBootstrap(): void {
    void this.completeFinished();
  }

  @Cron(CronExpression.EVERY_MINUTE, { name: 'reservations-expire-pending' })
  async expirePending(): Promise<void> {
    try {
      const expired = await withWriteLock(() => this.reservationsService.expirePending());
      if (expired > 0) this.logger.info({ expired }, 'Expired pending reservations');
    } catch (error) {
      this.logger.error({ err: error }, 'Failed to expire pending reservations');
    }
  }

  @Cron(CronExpression.EVERY_HOUR, { name: 'reservations-complete-finished' })
  async completeFinished(): Promise<void> {
    try {
      const completed = await withWriteLock(() => this.reservationsService.completeFinished());
      if (completed > 0) this.logger.info({ completed }, 'Completed finished reservations');
    } catch (error) {
      this.logger.error({ err: error }, 'Failed to complete finished reservations');
    }
  }
}
