import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { createTransport, Transporter } from 'nodemailer';
import { AppConfigService } from '../../../config/app-config.service';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly transporter: Transporter;

  constructor(
    private readonly config: AppConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(MailService.name);
    this.transporter = createTransport({
      host: config.get('SMTP_HOST'),
      port: config.get('SMTP_PORT'),
      secure: false,
      ignoreTLS: true,
      connectionTimeout: 3000,
      greetingTimeout: 3000,
      socketTimeout: 5000,
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.config.get('MAIL_FROM'), ...message });
  }

  sendInBackground(message: MailMessage): void {
    this.send(message).catch((error: unknown) => {
      this.logger.warn({ err: error, subject: message.subject }, 'Mail delivery failed');
    });
  }

  onModuleDestroy(): void {
    this.transporter.close();
  }
}
