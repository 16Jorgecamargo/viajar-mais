import { Global, Module } from '@nestjs/common';
import { MailService } from './channels/mail.service';
import { PushService } from './channels/push.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [NotificationsRepository, NotificationsService, MailService, PushService],
  exports: [NotificationsService, MailService],
})
export class NotificationsModule {}
