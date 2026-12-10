import { HttpStatus, Injectable } from '@nestjs/common';
import { CardBrand, cardBrandOf, CardDetailsInput, cardExpired, SavedCardInput, SavedCardView } from '@viajar/contracts';
import { createHmac } from 'node:crypto';
import { DataSource, EntityManager } from 'typeorm';
import { AppConfigService } from '../../config/app-config.service';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { requiredIso } from '../reservations/view-helpers';
import { SavedCard } from './entities/saved-card.entity';

export const MAX_SAVED_CARDS = 5;

export interface ChargeCard {
  brand: CardBrand;
  lastDigits: string;
  holder: string;
}

export function toSavedCardView(card: SavedCard, now: Date = new Date()): SavedCardView {
  return {
    id: card.id,
    brand: card.brand as CardBrand,
    lastDigits: card.lastDigits,
    holder: card.holder,
    expMonth: card.expMonth,
    expYear: card.expYear,
    nickname: card.nickname,
    expired: cardExpired(card.expMonth, card.expYear, now),
    createdAt: requiredIso(card.createdAt),
  };
}

@Injectable()
export class SavedCardsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: AppConfigService,
  ) {}

  async list(userId: string): Promise<{ items: SavedCardView[] }> {
    const cards = await this.dataSource
      .getRepository(SavedCard)
      .find({ where: { userId }, order: { createdAt: 'DESC', id: 'DESC' } });
    return { items: cards.map((card) => toSavedCardView(card)) };
  }

  async add(userId: string, input: SavedCardInput): Promise<SavedCardView> {
    const card = await this.dataSource.transaction((manager) => this.store(userId, input, input.nickname, manager));
    return toSavedCardView(card);
  }

  async rename(userId: string, id: string, nickname: string | null): Promise<SavedCardView> {
    const card = await this.findOwned(userId, id);
    card.nickname = nickname;
    return toSavedCardView(await this.dataSource.getRepository(SavedCard).save(card));
  }

  async remove(userId: string, id: string): Promise<void> {
    const card = await this.findOwned(userId, id);
    await this.dataSource.getRepository(SavedCard).delete({ id: card.id });
  }

  async resolveForCharge(userId: string, id: string, manager: EntityManager): Promise<ChargeCard> {
    const card = await this.findOwned(userId, id, manager);
    if (cardExpired(card.expMonth, card.expYear)) {
      throw new DomainException(
        'CARD_INVALID',
        'Este cartão salvo está vencido. Escolha outro ou cadastre um cartão novo.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    return { brand: card.brand as CardBrand, lastDigits: card.lastDigits, holder: card.holder };
  }

  chargeCardFrom(details: CardDetailsInput): ChargeCard {
    return { brand: cardBrandOf(details.number), lastDigits: details.number.slice(-4), holder: details.holder };
  }

  async store(userId: string, details: CardDetailsInput, nickname: string | null, manager: EntityManager): Promise<SavedCard> {
    const repository = manager.getRepository(SavedCard);
    const fingerprint = this.fingerprint(details.number);
    const existing = await repository.findOne({ where: { userId, fingerprint } });
    if (existing) {
      existing.holder = details.holder;
      existing.expMonth = details.expMonth;
      existing.expYear = details.expYear;
      if (nickname !== null) existing.nickname = nickname;
      return repository.save(existing);
    }
    if ((await repository.count({ where: { userId } })) >= MAX_SAVED_CARDS) {
      throw new DomainException(
        'CARD_INVALID',
        `Você já tem ${MAX_SAVED_CARDS} cartões salvos. Remova um antes de salvar outro.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    return repository.save(
      repository.create({
        userId,
        brand: cardBrandOf(details.number),
        lastDigits: details.number.slice(-4),
        holder: details.holder,
        expMonth: details.expMonth,
        expYear: details.expYear,
        nickname,
        fingerprint,
      }),
    );
  }

  private async findOwned(userId: string, id: string, manager: EntityManager = this.dataSource.manager): Promise<SavedCard> {
    const card = await manager.getRepository(SavedCard).findOne({ where: { id, userId } });
    if (!card) throw notFound('Cartão não encontrado.');
    return card;
  }

  private fingerprint(number: string): string {
    return createHmac('sha256', this.config.get('JWT_ACCESS_SECRET')).update(`card:${number}`).digest('hex');
  }
}
