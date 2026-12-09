import { HttpStatus, Injectable } from '@nestjs/common';
import { ListingStatus, PartnerAccommodation, RejectListingInput, SuspendListingInput } from '@viajar/contracts';
import { DomainException } from '../../common/errors/domain.exception';
import { NotificationsService } from '../notifications/notifications.service';
import { AccommodationsRepository } from './accommodations.repository';
import { Accommodation } from './entities/accommodation.entity';
import { toPartnerAccommodation } from './lodging.mappers';
import { accommodationNotFound } from './partner-accommodations.service';

const invalidTransition = (message: string) => new DomainException('CONFLICT', message, HttpStatus.CONFLICT);

@Injectable()
export class AccommodationModerationService {
  constructor(
    private readonly accommodationsRepository: AccommodationsRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async get(id: string): Promise<PartnerAccommodation> {
    const accommodation = await this.accommodationsRepository.findDetailed(id);
    if (!accommodation) throw accommodationNotFound();
    return toPartnerAccommodation(accommodation);
  }

  async approve(id: string): Promise<PartnerAccommodation> {
    const accommodation = await this.transition(id, ['pending_review'], 'published', null, 'Só anúncios em análise podem ser aprovados.');
    await this.notificationsService.notify(accommodation.partner.userId, {
      type: 'listing_approved',
      title: 'Hospedagem aprovada',
      body: `"${accommodation.name}" foi aprovada e já aparece nas buscas dos turistas.`,
      link: `/hospedagens/${accommodation.slug}`,
    });
    return this.get(id);
  }

  async reject(id: string, input: RejectListingInput): Promise<PartnerAccommodation> {
    const accommodation = await this.transition(
      id,
      ['pending_review'],
      'rejected',
      input.reason,
      'Só anúncios em análise podem ser recusados.',
    );
    await this.notificationsService.notify(accommodation.partner.userId, {
      type: 'listing_rejected',
      title: 'Hospedagem recusada',
      body: `"${accommodation.name}" não foi aprovada. Motivo: ${input.reason} Corrija e envie de novo para análise.`,
      link: `/parceiro/hospedagens/${accommodation.id}`,
    });
    return this.get(id);
  }

  async suspend(id: string, input: SuspendListingInput): Promise<PartnerAccommodation> {
    const reason = input.reason ? input.reason : null;
    const accommodation = await this.transition(id, ['published'], 'suspended', reason, 'Só anúncios publicados podem ser suspensos.');
    await this.notificationsService.notify(accommodation.partner.userId, {
      type: 'system',
      title: 'Hospedagem suspensa',
      body: `"${accommodation.name}" foi suspensa pela equipe Viajar+.${reason ? ` Motivo: ${reason}` : ''}`,
      link: `/parceiro/hospedagens/${accommodation.id}`,
    });
    return this.get(id);
  }

  async reinstate(id: string): Promise<PartnerAccommodation> {
    const accommodation = await this.transition(id, ['suspended'], 'published', null, 'Só anúncios suspensos podem ser reativados.');
    await this.notificationsService.notify(accommodation.partner.userId, {
      type: 'listing_approved',
      title: 'Hospedagem reativada',
      body: `"${accommodation.name}" voltou a aparecer nas buscas.`,
      link: `/hospedagens/${accommodation.slug}`,
    });
    return this.get(id);
  }

  private transition(
    id: string,
    from: ListingStatus[],
    to: ListingStatus,
    reason: string | null,
    message: string,
  ): Promise<Accommodation> {
    return this.accommodationsRepository.transaction(async (manager) => {
      const accommodation = await this.accommodationsRepository.findWithPartner(id, manager);
      if (!accommodation) throw accommodationNotFound();
      if (!from.includes(accommodation.status as ListingStatus)) throw invalidTransition(message);
      accommodation.status = to;
      accommodation.rejectionReason = reason;
      await this.accommodationsRepository.save(accommodation, manager);
      return accommodation;
    });
  }
}
