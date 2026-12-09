import { HttpStatus, Injectable } from '@nestjs/common';
import {
  CreateItineraryInput,
  CreateItineraryItemInput,
  FavoriteTarget,
  Itinerary as ItineraryView,
  ItineraryDay as ItineraryDayView,
  ItineraryItem as ItineraryItemView,
  ItineraryItemKind,
  ItineraryListItem,
  ItineraryReservation,
  ItinerarySummary,
  ItineraryVisibility,
  Paginated,
  PublicItinerary,
  PublicItineraryListItem,
  ReorderItineraryItemsInput,
  ReservationKind,
  ReservationStatus,
  UpdateItineraryDayInput,
  UpdateItineraryInput,
  UpdateItineraryItemInput,
} from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { firstName } from '../admin/reporting/metrics';
import { uniqueSlug } from '../content/slugify';
import { ListingCardsReader, listingKey } from '../favorites/listing-cards.reader';
import { ItineraryDay } from './entities/itinerary-day.entity';
import { ItineraryItem } from './entities/itinerary-item.entity';
import { TravelItinerary } from './entities/travel-itinerary.entity';
import { ItinerariesRepository, ReservationLink } from './itineraries.repository';
import { applyReorder, planItineraryDays } from './itinerary-days';

const DAY_NUMBER_SHIFT = 10_000;
const ITINERARY_NOT_FOUND = 'Roteiro não encontrado.';
const DAY_NOT_FOUND = 'Dia do roteiro não encontrado.';
const ITEM_NOT_FOUND = 'Atividade não encontrada.';
const RESERVATION_NOT_FOUND = 'Reserva não encontrada.';
const listingMissing: Record<FavoriteTarget, string> = {
  accommodation: 'Hospedagem não encontrada.',
  experience: 'Experiência não encontrada.',
};
const reservationKindByTarget: Record<FavoriteTarget, ReservationKind> = {
  accommodation: 'lodging',
  experience: 'experience',
};

interface ViewOptions {
  includeReservations: boolean;
}

function targetOf(item: ItineraryItem): { target: FavoriteTarget; id: string } | null {
  if (item.kind === 'accommodation' && item.accommodationId) return { target: 'accommodation', id: item.accommodationId };
  if (item.kind === 'experience' && item.experienceId) return { target: 'experience', id: item.experienceId };
  return null;
}

function toReservationView(link: ReservationLink): ItineraryReservation {
  return {
    id: link.id,
    code: link.code,
    kind: link.kind as ReservationKind,
    status: link.status as ReservationStatus,
    totalCents: link.totalCents,
    checkIn: link.checkIn,
    checkOut: link.checkOut,
    listingName: link.listingName,
  };
}

function destinationView(itinerary: TravelItinerary) {
  return itinerary.destination
    ? {
        id: itinerary.destination.id,
        slug: itinerary.destination.slug,
        name: itinerary.destination.name,
        regionCode: itinerary.destination.regionCode,
      }
    : null;
}

@Injectable()
export class ItinerariesService {
  constructor(
    private readonly itinerariesRepository: ItinerariesRepository,
    private readonly cards: ListingCardsReader,
  ) {}

  async list(userId: string, page: number, pageSize: number): Promise<Paginated<ItineraryListItem>> {
    const [itineraries, total] = await this.itinerariesRepository.listOwned(userId, page, pageSize);
    const counts = await this.itinerariesRepository.counts(itineraries.map((itinerary) => itinerary.id));
    return {
      data: itineraries.map((itinerary) => this.toListItem(itinerary, counts.get(itinerary.id))),
      meta: buildPaginationMeta(page, pageSize, total),
    };
  }

  async listPublic(page: number, pageSize: number): Promise<Paginated<PublicItineraryListItem>> {
    const [itineraries, total] = await this.itinerariesRepository.listPublic(page, pageSize);
    const counts = await this.itinerariesRepository.counts(itineraries.map((itinerary) => itinerary.id));
    return {
      data: itineraries.map((itinerary) => ({
        ...this.toListItem(itinerary, counts.get(itinerary.id)),
        authorFirstName: firstName(itinerary.user?.name),
      })),
      meta: buildPaginationMeta(page, pageSize, total),
    };
  }

  async publicDetail(slug: string): Promise<PublicItinerary> {
    const itinerary = await this.itinerariesRepository.findPublicBySlug(slug);
    if (!itinerary) throw notFound(ITINERARY_NOT_FOUND);
    const view = await this.toView(itinerary, { includeReservations: false });
    return { ...view, authorFirstName: firstName(itinerary.user?.name) };
  }

  async detail(userId: string, id: string): Promise<ItineraryView> {
    const itinerary = await this.findOwned(userId, id);
    return this.toView(itinerary, { includeReservations: true });
  }

  async create(userId: string, input: CreateItineraryInput): Promise<ItineraryView> {
    const created = await this.itinerariesRepository.transaction(async (manager) => {
      if (input.destinationId) await this.assertDestination(input.destinationId, manager);
      const itinerary = this.itinerariesRepository.build(
        {
          userId,
          title: input.title,
          destinationId: input.destinationId ?? null,
          startDate: input.startDate,
          endDate: input.endDate,
          notes: input.notes ?? null,
          visibility: input.visibility,
          slug: await this.generateSlug(input.title, manager),
        },
        manager,
      );
      const saved = await this.itinerariesRepository.saveItinerary(itinerary, manager);
      const plan = planItineraryDays(input.startDate, input.endDate, []);
      await this.itinerariesRepository.insertDays(saved.id, plan.create, manager);
      return saved;
    });
    return this.detail(userId, created.id);
  }

  async update(userId: string, id: string, input: UpdateItineraryInput): Promise<ItineraryView> {
    await this.itinerariesRepository.transaction(async (manager) => {
      const itinerary = await this.findOwned(userId, id, manager);
      if (input.destinationId) await this.assertDestination(input.destinationId, manager);
      const changes: Partial<Pick<TravelItinerary, 'title' | 'destinationId' | 'notes' | 'visibility' | 'startDate' | 'endDate'>> = {};
      if (input.title !== undefined) changes.title = input.title;
      if (input.destinationId !== undefined) changes.destinationId = input.destinationId;
      if (input.notes !== undefined) changes.notes = input.notes;
      if (input.visibility !== undefined) changes.visibility = input.visibility;
      const datesChanged =
        input.startDate !== undefined &&
        input.endDate !== undefined &&
        (input.startDate !== itinerary.startDate || input.endDate !== itinerary.endDate);
      if (input.startDate !== undefined && input.endDate !== undefined) {
        changes.startDate = input.startDate;
        changes.endDate = input.endDate;
      }
      await this.itinerariesRepository.updateItinerary(itinerary.id, changes, manager);
      Object.assign(itinerary, changes);
      if (datesChanged) await this.regenerateDays(itinerary, manager);
    });
    return this.detail(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.findOwned(userId, id);
    await this.itinerariesRepository.deleteItinerary(id);
  }

  async updateDay(userId: string, id: string, dayId: string, input: UpdateItineraryDayInput): Promise<ItineraryDayView> {
    const itinerary = await this.findOwned(userId, id);
    const day = await this.findDay(itinerary.id, dayId);
    day.title = input.title && input.title.length > 0 ? input.title : null;
    await this.itinerariesRepository.saveDay(day);
    const [view] = await this.toDayViews([day], { includeReservations: true });
    return view;
  }

  async listItems(userId: string, id: string, dayId: string): Promise<ItineraryItemView[]> {
    const itinerary = await this.findOwned(userId, id);
    const day = await this.findDay(itinerary.id, dayId);
    const [view] = await this.toDayViews([day], { includeReservations: true });
    return view.items;
  }

  async createItem(userId: string, id: string, dayId: string, input: CreateItineraryItemInput): Promise<ItineraryItemView> {
    const saved = await this.itinerariesRepository.transaction(async (manager) => {
      const itinerary = await this.findOwned(userId, id, manager);
      const day = await this.findDay(itinerary.id, dayId, manager);
      const kind = input.kind as ItineraryItemKind;
      const target = kind === 'note' ? null : (kind as FavoriteTarget);
      if (target && input.targetId) {
        const reservationLinked = input.reservationId
          ? await this.assertReservation(userId, input.reservationId, target, input.targetId, manager)
          : false;
        if (!reservationLinked) {
          const bookable = await this.itinerariesRepository.listingIsBookable(target, input.targetId, manager);
          if (!bookable) throw notFound(listingMissing[target]);
        }
      }
      const item = this.itinerariesRepository.buildItem(
        {
          dayId: day.id,
          position: await this.itinerariesRepository.nextPosition(day.id, manager),
          kind,
          accommodationId: target === 'accommodation' ? (input.targetId ?? null) : null,
          experienceId: target === 'experience' ? (input.targetId ?? null) : null,
          reservationId: target ? (input.reservationId ?? null) : null,
          startTime: input.startTime ?? null,
          endTime: input.endTime ?? null,
          note: input.note && input.note.length > 0 ? input.note : null,
        },
        manager,
      );
      return this.itinerariesRepository.saveItem(item, manager);
    });
    return this.itemView(saved);
  }

  async updateItem(
    userId: string,
    id: string,
    dayId: string,
    itemId: string,
    input: UpdateItineraryItemInput,
  ): Promise<ItineraryItemView> {
    const saved = await this.itinerariesRepository.transaction(async (manager) => {
      const itinerary = await this.findOwned(userId, id, manager);
      const day = await this.findDay(itinerary.id, dayId, manager);
      const item = await this.itinerariesRepository.findItem(day.id, itemId, manager);
      if (!item) throw notFound(ITEM_NOT_FOUND);
      const ref = targetOf(item);
      if (input.reservationId !== undefined) {
        if (input.reservationId === null) {
          item.reservationId = null;
        } else {
          if (!ref) {
            throw new DomainException('VALIDATION_FAILED', 'Uma anotação não pode ter reserva vinculada.', HttpStatus.BAD_REQUEST);
          }
          await this.assertReservation(userId, input.reservationId, ref.target, ref.id, manager);
          item.reservationId = input.reservationId;
        }
      }
      const startTime = input.startTime !== undefined ? input.startTime : item.startTime;
      const endTime = input.endTime !== undefined ? input.endTime : item.endTime;
      if (startTime && endTime && endTime < startTime) {
        throw new DomainException('VALIDATION_FAILED', 'O fim precisa ser depois do início.', HttpStatus.BAD_REQUEST, [
          { field: 'endTime', message: 'O fim precisa ser depois do início' },
        ]);
      }
      item.startTime = startTime;
      item.endTime = endTime;
      if (input.note !== undefined) {
        const note = input.note && input.note.length > 0 ? input.note : null;
        if (item.kind === 'note' && !note) {
          throw new DomainException('VALIDATION_FAILED', 'Escreva a anotação.', HttpStatus.BAD_REQUEST, [
            { field: 'note', message: 'Escreva a anotação' },
          ]);
        }
        item.note = note;
      }
      return this.itinerariesRepository.saveItem(item, manager);
    });
    return this.itemView(saved);
  }

  async removeItem(userId: string, id: string, dayId: string, itemId: string): Promise<void> {
    await this.itinerariesRepository.transaction(async (manager) => {
      const itinerary = await this.findOwned(userId, id, manager);
      const day = await this.findDay(itinerary.id, dayId, manager);
      const item = await this.itinerariesRepository.findItem(day.id, itemId, manager);
      if (!item) throw notFound(ITEM_NOT_FOUND);
      await this.itinerariesRepository.deleteItem(item.id, manager);
      const remaining = await this.itinerariesRepository.findItems([day.id], manager);
      for (const [position, other] of remaining.entries()) {
        if (other.position !== position) {
          await this.itinerariesRepository.updateItemPlacement(other.id, day.id, position, manager);
        }
      }
    });
  }

  async reorder(userId: string, id: string, input: ReorderItineraryItemsInput): Promise<ItineraryView> {
    await this.itinerariesRepository.transaction(async (manager) => {
      const itinerary = await this.findOwned(userId, id, manager);
      const days = await this.itinerariesRepository.findDays(itinerary.id, manager);
      const dayIds = new Set(days.map((day) => day.id));
      const items = await this.itinerariesRepository.findItems([...dayIds], manager);
      const itemIds = new Set(items.map((item) => item.id));
      for (const move of input.items) {
        if (!itemIds.has(move.id)) throw notFound(ITEM_NOT_FOUND);
        if (!dayIds.has(move.dayId)) throw notFound(DAY_NOT_FOUND);
      }
      const current = new Map(items.map((item) => [item.id, item]));
      const placements = applyReorder(
        items.map((item) => ({ id: item.id, dayId: item.dayId, position: item.position })),
        input.items,
      );
      for (const placement of placements) {
        const before = current.get(placement.id);
        if (before && (before.dayId !== placement.dayId || before.position !== placement.position)) {
          await this.itinerariesRepository.updateItemPlacement(placement.id, placement.dayId, placement.position, manager);
        }
      }
    });
    return this.detail(userId, id);
  }

  async summary(userId: string, id: string): Promise<ItinerarySummary> {
    const itinerary = await this.findOwned(userId, id);
    const days = await this.itinerariesRepository.findDays(itinerary.id);
    const items = await this.itinerariesRepository.findItems(days.map((day) => day.id));
    const links = await this.itinerariesRepository.reservationLinks(
      items.flatMap((item) => (item.reservationId ? [item.reservationId] : [])),
    );
    const refs = items.flatMap((item) => {
      const ref = targetOf(item);
      return ref ? [ref] : [];
    });
    const cards = await this.cards.cardsFor(refs);
    const reservations = [...links.values()].map(toReservationView);
    const activeReservations = reservations.filter((reservation) => reservation.status !== 'cancelled');
    const bookedTotalCents = activeReservations.reduce((total, reservation) => total + reservation.totalCents, 0);
    const unbooked = items.filter((item) => {
      if (!targetOf(item)) return false;
      if (!item.reservationId) return true;
      const link = links.get(item.reservationId);
      return !link || link.status === 'cancelled';
    });
    const estimatedUnbookedCents = unbooked.reduce((total, item) => {
      const ref = targetOf(item);
      const card = ref ? cards.get(listingKey(ref.target, ref.id)) : undefined;
      return total + (card?.fromPriceCents ?? 0);
    }, 0);
    const countKind = (list: ItineraryItem[], kind: ItineraryItemKind) => list.filter((item) => item.kind === kind).length;
    return {
      itineraryId: itinerary.id,
      title: itinerary.title,
      startDate: itinerary.startDate,
      endDate: itinerary.endDate,
      dayCount: days.length,
      counts: {
        items: items.length,
        accommodations: countKind(items, 'accommodation'),
        experiences: countKind(items, 'experience'),
        notes: countKind(items, 'note'),
        linkedReservations: reservations.length,
        unbookedServices: unbooked.length,
      },
      reservations,
      bookedTotalCents,
      estimatedUnbookedCents,
      estimatedTotalCents: bookedTotalCents + estimatedUnbookedCents,
      days: days.map((day) => {
        const dayItems = items.filter((item) => item.dayId === day.id);
        return {
          id: day.id,
          dayNumber: day.dayNumber,
          date: day.date,
          title: day.title,
          itemCount: dayItems.length,
          accommodations: countKind(dayItems, 'accommodation'),
          experiences: countKind(dayItems, 'experience'),
          notes: countKind(dayItems, 'note'),
        };
      }),
    };
  }

  private async regenerateDays(itinerary: TravelItinerary, manager: EntityManager): Promise<void> {
    if (!itinerary.startDate || !itinerary.endDate) return;
    const existing = await this.itinerariesRepository.findDays(itinerary.id, manager);
    const plan = planItineraryDays(itinerary.startDate, itinerary.endDate, existing);
    await this.itinerariesRepository.deleteDays(plan.remove, manager);
    for (const day of plan.keep) {
      await this.itinerariesRepository.updateDayNumber(day.id, day.dayNumber + DAY_NUMBER_SHIFT, day.date, manager);
    }
    for (const day of plan.keep) {
      await this.itinerariesRepository.updateDayNumber(day.id, day.dayNumber, day.date, manager);
    }
    await this.itinerariesRepository.insertDays(itinerary.id, plan.create, manager);
  }

  private async assertReservation(
    userId: string,
    reservationId: string,
    target: FavoriteTarget,
    targetId: string,
    manager: EntityManager,
  ): Promise<true> {
    const reservation = await this.itinerariesRepository.findUserReservation(userId, reservationId, manager);
    if (!reservation) throw notFound(RESERVATION_NOT_FOUND);
    const reservedTarget = target === 'accommodation' ? reservation.accommodationId : reservation.experienceId;
    if (reservation.kind !== reservationKindByTarget[target] || reservedTarget !== targetId) {
      throw new DomainException('VALIDATION_FAILED', 'Esta reserva é de outro serviço.', HttpStatus.BAD_REQUEST, [
        { field: 'reservationId', message: 'Esta reserva é de outro serviço' },
      ]);
    }
    return true;
  }

  private async assertDestination(destinationId: string, manager: EntityManager): Promise<void> {
    const exists = await this.itinerariesRepository.destinationExists(destinationId, manager);
    if (!exists) throw notFound('Destino não encontrado.');
  }

  private async generateSlug(title: string, manager: EntityManager): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const slug = uniqueSlug(title, 'roteiro');
      if (!(await this.itinerariesRepository.slugExists(slug, manager))) return slug;
    }
    return uniqueSlug(`roteiro ${Date.now()}`, 'roteiro');
  }

  private async findOwned(userId: string, id: string, manager?: EntityManager): Promise<TravelItinerary> {
    const itinerary = await this.itinerariesRepository.findOwned(userId, id, manager);
    if (!itinerary) throw notFound(ITINERARY_NOT_FOUND);
    return itinerary;
  }

  private async findDay(itineraryId: string, dayId: string, manager?: EntityManager): Promise<ItineraryDay> {
    const day = await this.itinerariesRepository.findDay(itineraryId, dayId, manager);
    if (!day) throw notFound(DAY_NOT_FOUND);
    return day;
  }

  private toListItem(
    itinerary: TravelItinerary,
    counts: { dayCount: number; itemCount: number } | undefined,
  ): ItineraryListItem {
    return {
      id: itinerary.id,
      title: itinerary.title,
      slug: itinerary.slug,
      destination: destinationView(itinerary),
      startDate: itinerary.startDate,
      endDate: itinerary.endDate,
      visibility: itinerary.visibility as ItineraryVisibility,
      dayCount: counts?.dayCount ?? 0,
      itemCount: counts?.itemCount ?? 0,
      updatedAt: new Date(itinerary.updatedAt).toISOString(),
    };
  }

  private async toView(itinerary: TravelItinerary, options: ViewOptions): Promise<ItineraryView> {
    const days = await this.itinerariesRepository.findDays(itinerary.id);
    return {
      id: itinerary.id,
      title: itinerary.title,
      slug: itinerary.slug,
      destination: destinationView(itinerary),
      startDate: itinerary.startDate,
      endDate: itinerary.endDate,
      notes: itinerary.notes,
      visibility: itinerary.visibility as ItineraryVisibility,
      days: await this.toDayViews(days, options),
      createdAt: new Date(itinerary.createdAt).toISOString(),
      updatedAt: new Date(itinerary.updatedAt).toISOString(),
    };
  }

  private async itemView(item: ItineraryItem): Promise<ItineraryItemView> {
    const [view] = await this.toItemViews([item], { includeReservations: true });
    return view;
  }

  private async toDayViews(days: ItineraryDay[], options: ViewOptions): Promise<ItineraryDayView[]> {
    const items = await this.itinerariesRepository.findItems(days.map((day) => day.id));
    const views = await this.toItemViews(items, options);
    return days.map((day) => ({
      id: day.id,
      dayNumber: day.dayNumber,
      date: day.date,
      title: day.title,
      items: views.filter((view) => view.dayId === day.id),
    }));
  }

  private async toItemViews(items: ItineraryItem[], options: ViewOptions): Promise<ItineraryItemView[]> {
    const refs = items.flatMap((item) => {
      const ref = targetOf(item);
      return ref ? [ref] : [];
    });
    const cards = await this.cards.cardsFor(refs);
    const links = options.includeReservations
      ? await this.itinerariesRepository.reservationLinks(items.flatMap((item) => (item.reservationId ? [item.reservationId] : [])))
      : new Map<string, ReservationLink>();
    return items.map((item) => {
      const ref = targetOf(item);
      const link = item.reservationId ? links.get(item.reservationId) : undefined;
      return {
        id: item.id,
        dayId: item.dayId,
        position: item.position,
        kind: item.kind as ItineraryItemKind,
        targetId: ref?.id ?? null,
        startTime: item.startTime,
        endTime: item.endTime,
        note: item.note,
        target: ref ? (cards.get(listingKey(ref.target, ref.id)) ?? null) : null,
        reservation: link ? toReservationView(link) : null,
      };
    });
  }
}
