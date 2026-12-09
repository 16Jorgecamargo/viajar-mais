import { HttpStatus, Injectable } from '@nestjs/common';
import {
  BulkSessionsInput,
  BulkSessionsResult,
  CreateSessionInput,
  MAX_BULK_SESSIONS,
  PartnerSession,
  PartnerSessionList,
  SessionParticipants,
  SessionRangeQuery,
  UpdateSessionInput,
} from '@viajar/contracts';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { saoPauloDayBounds } from '../catalog/calendar';
import { ApprovedPartner } from '../catalog/partner-access';
import { Experience } from './entities/experience.entity';
import { ExperiencesRepository } from './experiences.repository';
import { toPartnerSession } from './experiences.mappers';
import { experienceNotFound } from './partner-experiences.service';
import { planSessionStarts, sessionEnd } from './session-planning';

const sessionNotFound = () => notFound('Sessão não encontrada.');

@Injectable()
export class SessionsService {
  constructor(private readonly experiencesRepository: ExperiencesRepository) {}

  async list(partner: ApprovedPartner, experienceId: string, query: SessionRangeQuery): Promise<PartnerSessionList> {
    const experience = await this.requireExperience(partner.id, experienceId);
    const start = query.from ? saoPauloDayBounds(query.from).start : query.to ? null : new Date();
    const end = query.to ? saoPauloDayBounds(query.to).end : null;
    const sessions = await this.experiencesRepository.listSessions(experience.id, { start, end }, query.status);
    return { data: sessions.map((session) => toPartnerSession(session, experience)) };
  }

  async create(partner: ApprovedPartner, experienceId: string, input: CreateSessionInput): Promise<PartnerSession> {
    const experience = await this.requireExperience(partner.id, experienceId);
    const startsAt = new Date(input.startsAt);
    if (startsAt.getTime() <= Date.now()) {
      throw new DomainException('INVALID_DATE_RANGE', 'A sessão precisa começar no futuro.', HttpStatus.BAD_REQUEST);
    }
    const capacity = this.resolveCapacity(experience, input.capacity);
    const session = await this.experiencesRepository.transaction(async (manager) => {
      if (await this.experiencesRepository.sessionStartTaken(experience.id, startsAt, manager)) {
        throw new DomainException('CONFLICT', 'Já existe uma sessão neste horário.', HttpStatus.CONFLICT);
      }
      return this.experiencesRepository.saveSession(
        {
          experienceId: experience.id,
          startsAt,
          endsAt: sessionEnd(startsAt, experience.durationMinutes),
          capacity,
          reservedSeats: 0,
          priceCents: input.priceCents ?? null,
          status: 'open',
        },
        manager,
      );
    });
    return toPartnerSession(session, experience);
  }

  async bulkCreate(partner: ApprovedPartner, experienceId: string, input: BulkSessionsInput): Promise<BulkSessionsResult> {
    const experience = await this.requireExperience(partner.id, experienceId);
    const capacity = this.resolveCapacity(experience, input.capacity);
    const starts = planSessionStarts(input);
    if (starts.length > MAX_BULK_SESSIONS) {
      throw new DomainException(
        'VALIDATION_FAILED',
        `Gere no máximo ${MAX_BULK_SESSIONS} sessões por vez. Reduza o período, os dias ou os horários.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    if (starts.length === 0) return { created: 0, skipped: 0 };
    const created = await this.experiencesRepository.transaction((manager) =>
      this.experiencesRepository.insertSessions(
        starts.map((startsAt) => ({
          experienceId: experience.id,
          startsAt,
          endsAt: sessionEnd(startsAt, experience.durationMinutes),
          capacity,
          reservedSeats: 0,
          priceCents: input.priceCents ?? null,
          status: 'open' as const,
        })),
        manager,
      ),
    );
    return { created, skipped: starts.length - created };
  }

  async update(
    partner: ApprovedPartner,
    experienceId: string,
    sessionId: string,
    input: UpdateSessionInput,
  ): Promise<PartnerSession> {
    const experience = await this.requireExperience(partner.id, experienceId);
    const session = await this.experiencesRepository.transaction(async (manager) => {
      const current = await this.experiencesRepository.findSession(experience.id, sessionId, manager);
      if (!current) throw sessionNotFound();
      if (input.capacity !== undefined) {
        const capacity = this.resolveCapacity(experience, input.capacity);
        const updated = await this.experiencesRepository.updateSessionCapacity(current.id, capacity, manager);
        if (!updated) {
          throw new DomainException(
            'CONFLICT',
            'A capacidade não pode ficar menor que o número de vagas já reservadas.',
            HttpStatus.CONFLICT,
          );
        }
        current.capacity = capacity;
      }
      if (input.priceCents !== undefined) {
        await this.experiencesRepository.updateSessionPrice(current.id, input.priceCents, manager);
      }
      return (await this.experiencesRepository.findSession(experience.id, sessionId, manager)) ?? current;
    });
    return toPartnerSession(session, experience);
  }

  async cancel(partner: ApprovedPartner, experienceId: string, sessionId: string): Promise<PartnerSession> {
    const experience = await this.requireExperience(partner.id, experienceId);
    const session = await this.experiencesRepository.transaction(async (manager) => {
      const current = await this.experiencesRepository.findSession(experience.id, sessionId, manager);
      if (!current) throw sessionNotFound();
      if (current.status === 'cancelled') {
        throw new DomainException('CONFLICT', 'Esta sessão já foi cancelada.', HttpStatus.CONFLICT);
      }
      const cancelled = await this.experiencesRepository.cancelSession(current.id, manager);
      if (!cancelled) {
        throw new DomainException(
          'CONFLICT',
          'Sessão com participantes: cancele as reservas antes',
          HttpStatus.CONFLICT,
        );
      }
      current.status = 'cancelled';
      return current;
    });
    return toPartnerSession(session, experience);
  }

  async participants(partner: ApprovedPartner, experienceId: string, sessionId: string): Promise<SessionParticipants> {
    const experience = await this.requireExperience(partner.id, experienceId);
    const session = await this.experiencesRepository.findSession(experience.id, sessionId);
    if (!session) throw sessionNotFound();
    const rows = await this.experiencesRepository.participants(session.id);
    return {
      session: toPartnerSession(session, experience),
      totalParticipants: rows.reduce((total, row) => total + row.participants, 0),
      data: rows,
    };
  }

  private resolveCapacity(experience: Experience, requested: number | undefined): number {
    const capacity = requested ?? experience.maxCapacity;
    if (capacity > experience.maxCapacity) {
      throw new DomainException(
        'CAPACITY_EXCEEDED',
        `A sessão pode ter no máximo ${experience.maxCapacity} vagas, a capacidade máxima da experiência.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    return capacity;
  }

  private async requireExperience(partnerId: string, experienceId: string): Promise<Experience> {
    const experience = await this.experiencesRepository.findOwned(experienceId, partnerId);
    if (!experience) throw experienceNotFound();
    return experience;
  }
}
