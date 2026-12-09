import { HttpStatus, Injectable } from '@nestjs/common';
import { AdminExperience, ListingStatus, PartnerExperience, RejectListingInput, SuspendListingInput } from '@viajar/contracts';
import { DomainException } from '../../common/errors/domain.exception';
import { NotificationsService } from '../notifications/notifications.service';
import { ExperiencesRepository } from './experiences.repository';
import { Experience } from './entities/experience.entity';
import { toPartnerExperience, toPartnerSession } from './experiences.mappers';
import { experienceNotFound } from './partner-experiences.service';

const UPCOMING_SESSION_DAYS = 60;

const invalidTransition = (message: string) => new DomainException('CONFLICT', message, HttpStatus.CONFLICT);

@Injectable()
export class ExperienceModerationService {
  constructor(
    private readonly experiencesRepository: ExperiencesRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async get(id: string): Promise<PartnerExperience> {
    const experience = await this.experiencesRepository.findDetailed(id);
    if (!experience) throw experienceNotFound();
    return toPartnerExperience(experience);
  }

  async detail(id: string): Promise<AdminExperience> {
    const experience = await this.experiencesRepository.findDetailed(id);
    if (!experience) throw experienceNotFound();
    const start = new Date();
    const end = new Date(start.getTime() + UPCOMING_SESSION_DAYS * 86_400_000);
    const sessions = await this.experiencesRepository.listSessions(experience.id, { start, end });
    return {
      ...toPartnerExperience(experience),
      upcomingSessions: sessions.map((session) => toPartnerSession(session, experience)),
    };
  }

  async approve(id: string): Promise<PartnerExperience> {
    const experience = await this.transition(id, ['pending_review'], 'published', null, 'Só anúncios em análise podem ser aprovados.');
    await this.notificationsService.notify(experience.partner.userId, {
      type: 'listing_approved',
      title: 'Experiência aprovada',
      body: `"${experience.name}" foi aprovada e já aparece nas buscas dos turistas.`,
      link: `/experiencias/${experience.slug}`,
    });
    return this.get(id);
  }

  async reject(id: string, input: RejectListingInput): Promise<PartnerExperience> {
    const experience = await this.transition(
      id,
      ['pending_review'],
      'rejected',
      input.reason,
      'Só anúncios em análise podem ser recusados.',
    );
    await this.notificationsService.notify(experience.partner.userId, {
      type: 'listing_rejected',
      title: 'Experiência recusada',
      body: `"${experience.name}" não foi aprovada. Motivo: ${input.reason} Corrija e envie de novo para análise.`,
      link: `/parceiro/experiencias/${experience.id}`,
    });
    return this.get(id);
  }

  async suspend(id: string, input: SuspendListingInput): Promise<PartnerExperience> {
    const reason = input.reason ? input.reason : null;
    const experience = await this.transition(id, ['published'], 'suspended', reason, 'Só anúncios publicados podem ser suspensos.');
    await this.notificationsService.notify(experience.partner.userId, {
      type: 'system',
      title: 'Experiência suspensa',
      body: `"${experience.name}" foi suspensa pela equipe Viajar+.${reason ? ` Motivo: ${reason}` : ''}`,
      link: `/parceiro/experiencias/${experience.id}`,
    });
    return this.get(id);
  }

  async reinstate(id: string): Promise<PartnerExperience> {
    const experience = await this.transition(id, ['suspended'], 'published', null, 'Só anúncios suspensos podem ser reativados.');
    await this.notificationsService.notify(experience.partner.userId, {
      type: 'listing_approved',
      title: 'Experiência reativada',
      body: `"${experience.name}" voltou a aparecer nas buscas.`,
      link: `/experiencias/${experience.slug}`,
    });
    return this.get(id);
  }

  private transition(
    id: string,
    from: ListingStatus[],
    to: ListingStatus,
    reason: string | null,
    message: string,
  ): Promise<Experience> {
    return this.experiencesRepository.transaction(async (manager) => {
      const experience = await this.experiencesRepository.findWithPartner(id, manager);
      if (!experience) throw experienceNotFound();
      if (!from.includes(experience.status as ListingStatus)) throw invalidTransition(message);
      experience.status = to;
      experience.rejectionReason = reason;
      await this.experiencesRepository.save(experience, manager);
      return experience;
    });
  }
}
