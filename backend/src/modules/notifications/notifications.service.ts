import { Injectable } from '@nestjs/common';
import { NotificationItem, NotificationType, Paginated } from '@viajar/contracts';
import { PinoLogger } from 'nestjs-pino';
import { EntityManager } from 'typeorm';
import { notFound } from '../../common/errors/domain.exception';
import { mapPage } from '../../common/pagination/paginate';
import { MailService } from './channels/mail.service';
import { PushService } from './channels/push.service';
import { Notification } from './entities/notification.entity';
import { NotificationsRepository } from './notifications.repository';

export interface NotifyInput {
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
}

export function toNotificationItem(notification: Notification): NotificationItem {
  return {
    id: notification.id,
    type: notification.type as NotificationType,
    title: notification.title,
    body: notification.body,
    link: notification.link,
    readAt: notification.readAt ? new Date(notification.readAt).toISOString() : null,
    createdAt: new Date(notification.createdAt).toISOString(),
  };
}

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly mailService: MailService,
    private readonly pushService: PushService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(NotificationsService.name);
  }

  async notify(userId: string, input: NotifyInput, manager?: EntityManager): Promise<NotificationItem> {
    const notification = await this.notificationsRepository.create(
      { userId, type: input.type, title: input.title, body: input.body, link: input.link ?? null },
      manager,
    );
    this.dispatchChannels(userId, input);
    return toNotificationItem(notification);
  }

  async notifyAdmins(input: NotifyInput): Promise<void> {
    const adminIds = await this.notificationsRepository.findAdminIds();
    await Promise.all(adminIds.map((adminId) => this.notify(adminId, input)));
  }

  async list(userId: string, unreadOnly: boolean, page: number, pageSize: number): Promise<Paginated<NotificationItem>> {
    const result = await this.notificationsRepository.list(userId, unreadOnly, page, pageSize);
    return mapPage(result, toNotificationItem);
  }

  async unreadCount(userId: string): Promise<{ count: number }> {
    return { count: await this.notificationsRepository.countUnread(userId) };
  }

  async markRead(userId: string, id: string): Promise<NotificationItem> {
    const notification = await this.notificationsRepository.findOwned(id, userId);
    if (!notification) throw notFound('Notificação não encontrada.');
    return toNotificationItem(await this.notificationsRepository.markRead(notification));
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    return { updated: await this.notificationsRepository.markAllRead(userId) };
  }

  private dispatchChannels(userId: string, input: NotifyInput): void {
    void this.notificationsRepository
      .findRecipient(userId)
      .then((recipient) => {
        if (!recipient) return;
        if (!recipient.email.endsWith('@anon.viajar.local')) {
          this.mailService.sendInBackground({
            to: recipient.email,
            subject: input.title,
            text: `Olá, ${recipient.name}!\n\n${input.body}${input.link ? `\n\nAbrir: ${input.link}` : ''}\n\nEquipe Viajar+`,
          });
        }
        this.pushService.publishInBackground({
          topic: recipient.pushTopic,
          title: input.title,
          body: input.body,
          link: input.link,
        });
      })
      .catch((error: unknown) => this.logger.warn({ err: error }, 'Notification dispatch failed'));
  }
}
