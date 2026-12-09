import { datesInRange } from '../admin/reporting/dates';

export interface ExistingDay {
  id: string;
  dayNumber: number;
  date: string | null;
}

export interface KeptDay {
  id: string;
  dayNumber: number;
  date: string;
}

export interface NewDay {
  dayNumber: number;
  date: string;
}

export interface DayPlan {
  keep: KeptDay[];
  create: NewDay[];
  remove: string[];
}

export function planItineraryDays(startDate: string, endDate: string, existing: ExistingDay[]): DayPlan {
  const targetDates = datesInRange(startDate, endDate);
  const ordered = [...existing].sort((first, second) => first.dayNumber - second.dayNumber);
  const targetSet = new Set(targetDates);
  const overlaps = ordered.some((day) => day.date !== null && targetSet.has(day.date));
  const keep: KeptDay[] = [];
  const create: NewDay[] = [];
  const keptIds = new Set<string>();

  if (overlaps) {
    const byDate = new Map<string, ExistingDay>();
    for (const day of ordered) {
      if (day.date !== null && !byDate.has(day.date)) byDate.set(day.date, day);
    }
    targetDates.forEach((date, index) => {
      const match = byDate.get(date);
      if (match) {
        keep.push({ id: match.id, dayNumber: index + 1, date });
        keptIds.add(match.id);
      } else {
        create.push({ dayNumber: index + 1, date });
      }
    });
  } else {
    targetDates.forEach((date, index) => {
      const match = ordered[index];
      if (match) {
        keep.push({ id: match.id, dayNumber: index + 1, date });
        keptIds.add(match.id);
      } else {
        create.push({ dayNumber: index + 1, date });
      }
    });
  }

  const remove = ordered.filter((day) => !keptIds.has(day.id)).map((day) => day.id);
  return { keep, create, remove };
}

export interface PositionedItem {
  id: string;
  dayId: string;
  position: number;
}

export interface ReorderMove {
  id: string;
  dayId: string;
  position: number;
}

export function applyReorder(items: PositionedItem[], moves: ReorderMove[]): PositionedItem[] {
  const moveById = new Map(moves.map((move) => [move.id, move]));
  const staged = items.map((item) => {
    const move = moveById.get(item.id);
    return {
      id: item.id,
      dayId: move ? move.dayId : item.dayId,
      position: move ? move.position : item.position,
      moved: Boolean(move),
      previous: item.position,
    };
  });
  const byDay = new Map<string, typeof staged>();
  for (const item of staged) {
    const group = byDay.get(item.dayId) ?? [];
    group.push(item);
    byDay.set(item.dayId, group);
  }
  const result: PositionedItem[] = [];
  for (const [dayId, group] of byDay) {
    group
      .sort((first, second) => {
        if (first.position !== second.position) return first.position - second.position;
        if (first.moved !== second.moved) return first.moved ? -1 : 1;
        return first.previous - second.previous;
      })
      .forEach((item, index) => result.push({ id: item.id, dayId, position: index }));
  }
  return result;
}
