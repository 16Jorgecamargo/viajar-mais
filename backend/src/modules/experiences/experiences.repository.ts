import { Injectable } from '@nestjs/common';
import { ListingStatus, Paginated, SessionStatus } from '@viajar/contracts';
import { DataSource, EntityManager, In, MoreThan } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { Destination } from '../geo/entities/destination.entity';
import { ReservationItem } from '../reservations/entities/reservation-item.entity';
import { ExperiencePhoto } from './entities/experience-photo.entity';
import { ExperienceSession } from './entities/experience-session.entity';
import { Experience } from './entities/experience.entity';

export interface ParticipantRow {
  reservationId: string;
  reservationCode: string;
  name: string;
  phone: string | null;
  participants: number;
  status: string;
}

export interface SessionInsert {
  experienceId: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  reservedSeats: number;
  priceCents: number | null;
  status: SessionStatus;
}

@Injectable()
export class ExperiencesRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  private manager(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  findPublishedBySlug(slug: string): Promise<Experience | null> {
    return this.dataSource
      .getRepository(Experience)
      .createQueryBuilder('experience')
      .innerJoinAndSelect('experience.partner', 'partner')
      .innerJoinAndSelect('experience.destination', 'destination')
      .innerJoinAndSelect('destination.region', 'region')
      .innerJoinAndSelect('experience.category', 'category')
      .leftJoinAndSelect('experience.photos', 'photo')
      .where('experience.slug = :slug', { slug })
      .andWhere("experience.status = 'published'")
      .andWhere("partner.status = 'approved'")
      .getOne();
  }

  findDetailed(id: string, partnerId?: string, manager?: EntityManager): Promise<Experience | null> {
    const query = this.manager(manager)
      .getRepository(Experience)
      .createQueryBuilder('experience')
      .innerJoinAndSelect('experience.partner', 'partner')
      .innerJoinAndSelect('experience.destination', 'destination')
      .innerJoinAndSelect('destination.region', 'region')
      .innerJoinAndSelect('experience.category', 'category')
      .leftJoinAndSelect('experience.photos', 'photo')
      .where('experience.id = :id', { id });
    if (partnerId) query.andWhere('experience.partnerId = :partnerId', { partnerId });
    return query.getOne();
  }

  findOwned(id: string, partnerId: string, manager?: EntityManager): Promise<Experience | null> {
    return this.manager(manager).getRepository(Experience).findOne({ where: { id, partnerId } });
  }

  findWithPartner(id: string, manager?: EntityManager): Promise<Experience | null> {
    return this.manager(manager).getRepository(Experience).findOne({ where: { id }, relations: { partner: true } });
  }

  listByPartner(
    partnerId: string,
    status: ListingStatus | undefined,
    page: number,
    pageSize: number,
    now: Date,
  ): Promise<Paginated<Experience>> {
    const query = this.dataSource
      .getRepository(Experience)
      .createQueryBuilder('experience')
      .innerJoinAndSelect('experience.destination', 'destination')
      .innerJoinAndSelect('experience.category', 'category')
      .loadRelationCountAndMap('experience.upcomingSessions', 'experience.sessions', 'session', (sessions) =>
        sessions.where("session.status = 'open' AND session.startsAt > :now", { now }),
      )
      .where('experience.partnerId = :partnerId', { partnerId })
      .orderBy('experience.updatedAt', 'DESC')
      .addOrderBy('experience.id', 'ASC');
    if (status) query.andWhere('experience.status = :status', { status });
    return paginate(query, page, pageSize);
  }

  findPhotosFor(experienceIds: string[]): Promise<ExperiencePhoto[]> {
    if (experienceIds.length === 0) return Promise.resolve([]);
    return this.dataSource.getRepository(ExperiencePhoto).find({
      where: { experienceId: In(experienceIds) },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  slugTaken(slug: string): Promise<boolean> {
    return this.dataSource.getRepository(Experience).exists({ where: { slug }, withDeleted: true });
  }

  findDestination(id: string): Promise<Destination | null> {
    return this.dataSource.getRepository(Destination).findOne({ where: { id } });
  }

  build(values: Partial<Experience>): Experience {
    return this.dataSource.getRepository(Experience).create(values);
  }

  save(experience: Experience, manager?: EntityManager): Promise<Experience> {
    return this.manager(manager).getRepository(Experience).save(experience);
  }

  async softDelete(id: string): Promise<void> {
    await this.dataSource.getRepository(Experience).softDelete({ id });
  }

  hasFutureReservedSessions(experienceId: string, now: Date): Promise<boolean> {
    return this.dataSource.getRepository(ExperienceSession).exists({
      where: { experienceId, startsAt: MoreThan(now), reservedSeats: MoreThan(0), status: 'open' },
    });
  }

  countPhotos(experienceId: string): Promise<number> {
    return this.dataSource.getRepository(ExperiencePhoto).count({ where: { experienceId } });
  }

  listPhotos(experienceId: string): Promise<ExperiencePhoto[]> {
    return this.dataSource
      .getRepository(ExperiencePhoto)
      .find({ where: { experienceId }, order: { sortOrder: 'ASC', id: 'ASC' } });
  }

  addPhoto(values: Partial<ExperiencePhoto>): Promise<ExperiencePhoto> {
    const repository = this.dataSource.getRepository(ExperiencePhoto);
    return repository.save(repository.create(values));
  }

  findPhoto(experienceId: string, photoId: string): Promise<ExperiencePhoto | null> {
    return this.dataSource.getRepository(ExperiencePhoto).findOne({ where: { id: photoId, experienceId } });
  }

  async deletePhoto(photoId: string): Promise<void> {
    await this.dataSource.getRepository(ExperiencePhoto).delete({ id: photoId });
  }

  async reorderPhotos(photoIds: string[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      for (const [index, id] of photoIds.entries()) {
        await manager.getRepository(ExperiencePhoto).update({ id }, { sortOrder: index });
      }
    });
  }

  listSessions(
    experienceId: string,
    range: { start: Date | null; end: Date | null },
    status?: SessionStatus,
    limit = 500,
  ): Promise<ExperienceSession[]> {
    const query = this.dataSource
      .getRepository(ExperienceSession)
      .createQueryBuilder('session')
      .where('session.experienceId = :experienceId', { experienceId })
      .orderBy('session.startsAt', 'ASC')
      .take(limit);
    if (range.start) query.andWhere('session.startsAt >= :start', { start: range.start });
    if (range.end) query.andWhere('session.startsAt < :end', { end: range.end });
    if (status) query.andWhere('session.status = :status', { status });
    return query.getMany();
  }

  findSession(experienceId: string, sessionId: string, manager?: EntityManager): Promise<ExperienceSession | null> {
    return this.manager(manager)
      .getRepository(ExperienceSession)
      .findOne({ where: { id: sessionId, experienceId } });
  }

  sessionStartTaken(experienceId: string, startsAt: Date, manager?: EntityManager): Promise<boolean> {
    return this.manager(manager).getRepository(ExperienceSession).exists({ where: { experienceId, startsAt } });
  }

  saveSession(session: Partial<ExperienceSession>, manager?: EntityManager): Promise<ExperienceSession> {
    const repository = this.manager(manager).getRepository(ExperienceSession);
    return repository.save(repository.create(session));
  }

  async insertSessions(rows: SessionInsert[], manager: EntityManager): Promise<number> {
    const repository = manager.getRepository(ExperienceSession);
    const before = await repository.count({ where: { experienceId: rows[0]?.experienceId } });
    for (let start = 0; start < rows.length; start += 200) {
      await manager
        .createQueryBuilder()
        .insert()
        .into(ExperienceSession)
        .values(rows.slice(start, start + 200))
        .orIgnore()
        .execute();
    }
    const after = await repository.count({ where: { experienceId: rows[0]?.experienceId } });
    return after - before;
  }

  async updateSessionCapacity(sessionId: string, capacity: number, manager: EntityManager): Promise<boolean> {
    const result = await manager
      .createQueryBuilder()
      .update(ExperienceSession)
      .set({ capacity })
      .where('id = :sessionId AND reserved_seats <= :capacity', { sessionId, capacity })
      .execute();
    return (result.affected ?? 0) > 0;
  }

  async updateSessionPrice(sessionId: string, priceCents: number | null, manager: EntityManager): Promise<void> {
    await manager.createQueryBuilder().update(ExperienceSession).set({ priceCents }).where('id = :sessionId', { sessionId }).execute();
  }

  async cancelSession(sessionId: string, manager: EntityManager): Promise<boolean> {
    const result = await manager
      .createQueryBuilder()
      .update(ExperienceSession)
      .set({ status: 'cancelled' })
      .where("id = :sessionId AND reserved_seats = 0 AND status = 'open'", { sessionId })
      .execute();
    return (result.affected ?? 0) > 0;
  }

  async participants(sessionId: string): Promise<ParticipantRow[]> {
    const rows = await this.dataSource
      .getRepository(ReservationItem)
      .createQueryBuilder('item')
      .withDeleted()
      .innerJoin('item.reservation', 'reservation')
      .innerJoin('reservation.user', 'user')
      .select('reservation.id', 'reservationId')
      .addSelect('reservation.code', 'reservationCode')
      .addSelect('user.name', 'name')
      .addSelect('user.phone', 'phone')
      .addSelect('item.quantity', 'participants')
      .addSelect('reservation.status', 'status')
      .where('item.sessionId = :sessionId', { sessionId })
      .andWhere('reservation.status IN (:...statuses)', { statuses: ['confirmed', 'completed'] })
      .orderBy('user.name', 'ASC')
      .getRawMany<ParticipantRow>();
    return rows.map((row) => ({ ...row, participants: Number(row.participants) }));
  }
}
