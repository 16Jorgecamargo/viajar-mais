import {
  FinancialReport,
  FinancialReportRow,
  MonthlyRevenue,
  OccupancyWindow,
  ReservationReport,
  ReservationReportRow,
  ReservationStatusCounts,
  reservationStatuses,
} from '@viajar/contracts';

export function occupancyRate(reserved: number, capacity: number): number {
  if (!Number.isFinite(reserved) || !Number.isFinite(capacity) || capacity <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, reserved / capacity));
  return Math.round(ratio * 10_000) / 10_000;
}

export function buildOccupancyWindow(from: string, to: string, reserved: number, capacity: number): OccupancyWindow {
  const safeReserved = Math.max(0, Math.trunc(Number(reserved) || 0));
  const safeCapacity = Math.max(0, Math.trunc(Number(capacity) || 0));
  return { from, to, reserved: safeReserved, capacity: safeCapacity, rate: occupancyRate(safeReserved, safeCapacity) };
}

export interface MonthlyRevenueRow {
  month: string;
  type: string;
  amount: number;
}

export function fillMonthlyRevenue(months: string[], rows: MonthlyRevenueRow[]): MonthlyRevenue[] {
  return months.map((month) => {
    const chargesCents = sumWhere(rows, month, 'charge');
    const refundsCents = sumWhere(rows, month, 'refund');
    return { month, chargesCents, refundsCents, netCents: chargesCents - refundsCents };
  });
}

function sumWhere(rows: MonthlyRevenueRow[], month: string, type: string): number {
  return rows
    .filter((row) => row.month === month && row.type === type)
    .reduce((total, row) => total + Math.trunc(Number(row.amount) || 0), 0);
}

export function buildStatusCounts(rows: { status: string; total: number }[]): ReservationStatusCounts {
  const counts: ReservationStatusCounts = { total: 0, pending_payment: 0, confirmed: 0, completed: 0, cancelled: 0 };
  for (const row of rows) {
    const amount = Math.trunc(Number(row.total) || 0);
    if ((reservationStatuses as readonly string[]).includes(row.status)) {
      counts[row.status as keyof Omit<ReservationStatusCounts, 'total'>] += amount;
    }
    counts.total += amount;
  }
  return counts;
}

export function firstName(fullName: string | null | undefined): string {
  const trimmed = (fullName ?? '').trim();
  if (!trimmed) return 'Viajante';
  return trimmed.split(/\s+/)[0];
}

export const countedChargeStatuses = ['approved', 'refunded'] as const;
export const countedRefundStatuses = ['approved', 'refunded'] as const;

export function summarizeReservations(rows: ReservationReportRow[]): ReservationReport['totals'] {
  const statusTotals = new Map<string, number>();
  for (const row of rows) statusTotals.set(row.status, (statusTotals.get(row.status) ?? 0) + 1);
  return {
    count: buildStatusCounts([...statusTotals].map(([status, total]) => ({ status, total }))),
    grossCents: rows.filter((row) => row.paid).reduce((total, row) => total + row.totalCents, 0),
    refundCents: rows.reduce((total, row) => total + row.refundCents, 0),
  };
}

export function summarizeFinancial(rows: FinancialReportRow[]): FinancialReport['totals'] {
  const counted = (row: FinancialReportRow, statuses: readonly string[]) => statuses.includes(row.status);
  const chargesCents = rows
    .filter((row) => row.type === 'charge' && counted(row, countedChargeStatuses))
    .reduce((total, row) => total + row.amountCents, 0);
  const refundsCents = rows
    .filter((row) => row.type === 'refund' && counted(row, countedRefundStatuses))
    .reduce((total, row) => total + row.amountCents, 0);
  const declinedCount = rows.filter((row) => row.status === 'declined').length;
  return { chargesCents, refundsCents, declinedCount, netCents: chargesCents - refundsCents };
}

export function monthsInPeriod(from: string, to: string): string[] {
  const months: string[] = [];
  let [year, month] = from.slice(0, 7).split('-').map(Number);
  const last = to.slice(0, 7);
  while (true) {
    const current = `${year}-${String(month).padStart(2, '0')}`;
    months.push(current);
    if (current >= last || months.length > 24) break;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

export function revenueByMonthFromRows(from: string, to: string, rows: FinancialReportRow[]): MonthlyRevenue[] {
  const monthlyRows: MonthlyRevenueRow[] = rows
    .filter((row) => row.status !== 'declined')
    .map((row) => ({ month: saoPauloMonth(row.processedAt), type: row.type, amount: row.amountCents }));
  return fillMonthlyRevenue(monthsInPeriod(from, to), monthlyRows);
}

const SAO_PAULO_OFFSET_MS = 3 * 60 * 60 * 1000;

export function saoPauloMonth(instant: string): string {
  const parsed = Date.parse(instant);
  if (Number.isNaN(parsed)) return instant.slice(0, 7);
  return new Date(parsed - SAO_PAULO_OFFSET_MS).toISOString().slice(0, 7);
}
