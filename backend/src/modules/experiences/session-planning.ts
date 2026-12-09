import { dateRange, saoPauloInstant, weekdayOf } from '../catalog/calendar';

export interface SessionPlanInput {
  from: string;
  to: string;
  weekdays: number[];
  times: string[];
}

export function planSessionStarts(input: SessionPlanInput, now: Date = new Date()): Date[] {
  const weekdays = new Set(input.weekdays);
  const times = [...new Set(input.times)].sort();
  const starts: Date[] = [];
  for (const date of dateRange(input.from, input.to)) {
    if (!weekdays.has(weekdayOf(date))) continue;
    for (const time of times) {
      const startsAt = saoPauloInstant(date, time);
      if (startsAt.getTime() > now.getTime()) starts.push(startsAt);
    }
  }
  return starts;
}

export function sessionEnd(startsAt: Date, durationMinutes: number): Date {
  return new Date(startsAt.getTime() + durationMinutes * 60_000);
}

export function seatsLeft(session: { capacity: number; reservedSeats: number; status: string }): number {
  if (session.status !== 'open') return 0;
  return Math.max(0, session.capacity - session.reservedSeats);
}
