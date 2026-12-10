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
    const user = config.get('SMTP_USER');
    const requireTls = config.get('SMTP_REQUIRE_TLS');
    this.transporter = createTransport({
      host: config.get('SMTP_HOST'),
      port: config.get('SMTP_PORT'),
      secure: config.get('SMTP_SECURE'),
      requireTLS: requireTls,
      ignoreTLS: !requireTls && !config.get('SMTP_SECURE'),
      auth: user ? { user, pass: config.get('SMTP_PASS') ?? '' } : undefined,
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
