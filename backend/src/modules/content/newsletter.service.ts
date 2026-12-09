import { Injectable } from '@nestjs/common';
import { MessageResponse, NewsletterStatus } from '@viajar/contracts';
import { AppConfigService } from '../../config/app-config.service';
import { DomainException } from '../../common/errors/domain.exception';
import { generateOpaqueToken, hashToken } from '../auth/token.util';
import { MailService } from '../notifications/channels/mail.service';
import { ContentRepository } from './content.repository';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';

const SUBSCRIBE_MESSAGE = 'Pronto! Se este e-mail ainda não recebe a newsletter, enviamos um link para confirmar a inscrição.';

function invalidLink(): DomainException {
  return new DomainException('INVALID_TOKEN', 'Este link não é válido ou já foi substituído por um mais novo.');
}

@Injectable()
export class NewsletterService {
  constructor(
    private readonly contentRepository: ContentRepository,
    private readonly mailService: MailService,
    private readonly config: AppConfigService,
  ) {}

  async subscribe(email: string): Promise<MessageResponse> {
    const existing = await this.contentRepository.findSubscriptionByEmail(email);
    if (existing && existing.confirmedAt && !existing.unsubscribedAt) {
      return { message: SUBSCRIBE_MESSAGE };
    }
    const token = generateOpaqueToken();
    const subscription = existing ?? this.contentRepository.buildSubscription({ email });
    subscription.confirmTokenHash = hashToken(token);
    subscription.confirmedAt = null;
    subscription.unsubscribedAt = null;
    try {
      await this.contentRepository.saveSubscription(subscription);
    } catch (error) {
      const raced = await this.contentRepository.findSubscriptionByEmail(email);
      if (raced) return { message: SUBSCRIBE_MESSAGE };
      throw error;
    }
    this.sendConfirmation(email, token);
    return { message: SUBSCRIBE_MESSAGE };
  }

  async confirm(token: string): Promise<NewsletterStatus> {
    const subscription = await this.findByToken(token);
    if (subscription.unsubscribedAt) {
      return { status: 'unsubscribed', message: 'Esta inscrição foi cancelada. Inscreva-se de novo quando quiser.' };
    }
    if (!subscription.confirmedAt) {
      subscription.confirmedAt = new Date();
      await this.contentRepository.saveSubscription(subscription);
    }
    return { status: 'confirmed', message: 'Inscrição confirmada. Você vai receber nossas novidades sobre o Paraná.' };
  }

  async unsubscribe(token: string): Promise<NewsletterStatus> {
    const subscription = await this.findByToken(token);
    if (!subscription.unsubscribedAt) {
      subscription.unsubscribedAt = new Date();
      await this.contentRepository.saveSubscription(subscription);
    }
    return { status: 'unsubscribed', message: 'Inscrição cancelada. Você não vai mais receber a newsletter.' };
  }

  private async findByToken(token: string): Promise<NewsletterSubscription> {
    const subscription = await this.contentRepository.findSubscriptionByToken(hashToken(token));
    if (!subscription) throw invalidLink();
    return subscription;
  }

  private sendConfirmation(email: string, token: string): void {
    const appUrl = this.config.get('APP_URL').replace(/\/$/, '');
    const confirmUrl = `${appUrl}/newsletter/confirmar?token=${token}`;
    const unsubscribeUrl = `${appUrl}/newsletter/cancelar?token=${token}`;
    this.mailService.sendInBackground({
      to: email,
      subject: 'Confirme sua inscrição na newsletter do Viajar+',
      text: [
        'Olá!',
        '',
        'Recebemos um pedido para enviar a newsletter do Viajar+ para este e-mail.',
        `Para confirmar, abra este link: ${confirmUrl}`,
        '',
        'Se não foi você, ignore esta mensagem. Para cancelar a qualquer momento:',
        unsubscribeUrl,
        '',
        'Equipe Viajar+',
      ].join('\n'),
      html: [
        '<p>Olá!</p>',
        '<p>Recebemos um pedido para enviar a newsletter do Viajar+ para este e-mail.</p>',
        `<p><a href="${confirmUrl}">Confirmar inscrição</a></p>`,
        `<p>Se não foi você, ignore esta mensagem. Para cancelar a qualquer momento, <a href="${unsubscribeUrl}">clique aqui</a>.</p>`,
        '<p>Equipe Viajar+</p>',
      ].join(''),
    });
  }
}
