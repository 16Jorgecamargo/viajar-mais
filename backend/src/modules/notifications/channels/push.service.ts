import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { AppConfigService } from '../../../config/app-config.service';

export interface PushMessage {
  topic: string;
  title: string;
  body: string;
  link?: string | null;
}

@Injectable()
export class PushService {
  constructor(
    private readonly config: AppConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PushService.name);
  }

  async publish(message: PushMessage): Promise<void> {
    const appUrl = this.config.get('APP_URL');
    const response = await fetch(this.config.get('NTFY_URL'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: message.topic,
        title: message.title,
        message: message.body,
        click: message.link ? new URL(message.link, appUrl).toString() : undefined,
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      throw new Error(`ntfy responded with status ${response.status}`);
    }
  }

  publishInBackground(message: PushMessage): void {
    this.publish(message).catch((error: unknown) => {
      this.logger.warn({ err: error, topic: message.topic }, 'Push delivery failed');
    });
  }
}
