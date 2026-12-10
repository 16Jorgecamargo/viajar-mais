import { buildCsv, escapeCsvField, formatCentsBr, formatDateBr } from './csv';
import { addDays, lastMonths, occupancyRanges } from './dates';
import {
  buildOccupancyWindow,
  buildStatusCounts,
  fillMonthlyRevenue,
  occupancyRate,
  saoPauloMonth,
  summarizeReservations,
} from './metrics';
import { ReservationReportRow } from '@viajar/contracts';

describe('CSV builder', () => {
  it('writes a header, uses ; as separator, CRLF line breaks and a BOM for Excel', () => {
    const csv = buildCsv(
      [
        { header: 'Código', value: (row: { code: string; total: number }) => row.code },
        { header: 'Total (R$)', value: (row: { code: string; total: number }) => formatCentsBr(row.total) },
      ],
      [
        { code: 'VJ-1', total: 123456 },
        { code: 'VJ-2', total: 990 },
      ],
    );
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual(['Código;Total (R$)', 'VJ-1;1.234,56', 'VJ-2;9,90', '']);
  });

  it('quotes fields with separators, quotes or line breaks and neutralizes formulas', () => {
    expect(escapeCsvField('Pousada; Mar')).toBe('"Pousada; Mar"');
    expect(escapeCsvField('Diz "oi"')).toBe('"Diz ""oi"""');
    expect(escapeCsvField('linha\nnova')).toBe('"linha\nnova"');
    expect(escapeCsvField('=SOMA(A1)')).toBe("'=SOMA(A1)");
    expect(escapeCsvField('-12,00')).toBe('-12,00');
    expect(escapeCsvField('-1.234,56')).toBe('-1.234,56');
    expect(escapeCsvField('-1+1')).toBe("'-1+1");
    expect(escapeCsvField('-2+3+cmd|calc')).toBe("'-2+3+cmd|calc");
    expect(escapeCsvField('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(escapeCsvField(null)).toBe('');
  });

  it('formats dates the Brazilian way', () => {
    expect(formatDateBr('2026-12-09')).toBe('09/12/2026');
  });
});

describe('occupancy and revenue metrics', () => {
  it('computes reserved over total units, rounded and clamped', () => {
    expect(occupancyRate(15, 60)).toBe(0.25);
    expect(occupancyRate(1, 3)).toBe(0.3333);
    expect(occupancyRate(5, 0)).toBe(0);
    expect(occupancyRate(80, 60)).toBe(1);
    expect(buildOccupancyWindow('2026-12-09', '2027-01-07', 12, 40)).toEqual({
      from: '2026-12-09',
      to: '2027-01-07',
      reserved: 12,
      capacity: 40,
      rate: 0.3,
    });
  });

  it('builds the next and last 30 day windows around today', () => {
    expect(occupancyRanges('2026-12-09')).toEqual({
      next30Days: { from: '2026-12-09', to: '2027-01-07' },
      last30Days: { from: '2026-11-09', to: '2026-12-08' },
    });
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('fills missing months with zero and nets refunds out of charges', () => {
    const months = lastMonths(3, new Date('2026-12-09T12:00:00Z'));
    expect(months).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(
      fillMonthlyRevenue(months, [
        { month: '2026-11', type: 'charge', amount: 50000 },
        { month: '2026-11', type: 'refund', amount: 10000 },
        { month: '2026-12', type: 'charge', amount: 2000 },
      ]),
    ).toEqual([
      { month: '2026-10', chargesCents: 0, refundsCents: 0, netCents: 0 },
      { month: '2026-11', chargesCents: 50000, refundsCents: 10000, netCents: 40000 },
      { month: '2026-12', chargesCents: 2000, refundsCents: 0, netCents: 2000 },
    ]);
  });

  it('counts reservations per status with a total', () => {
    expect(buildStatusCounts([{ status: 'confirmed', total: 2 }, { status: 'cancelled', total: 1 }])).toEqual({
      total: 3,
      pending_payment: 0,
      confirmed: 2,
      completed: 0,
      cancelled: 1,
    });
  });
});

describe('reservation report totals', () => {
  const row = (status: ReservationReportRow['status'], paid: boolean, totalCents: number): ReservationReportRow => ({
    id: '00000000-0000-4000-8000-000000000000',
    code: 'VJ-TESTE',
    kind: 'lodging',
    status,
    listingName: 'Pousada',
    partnerName: 'Parceiro',
    guestName: 'Ana',
    guestEmail: null,
    serviceDate: null,
    checkOut: null,
    guests: 2,
    totalCents,
    refundCents: 0,
    paid,
    createdAt: '2026-12-01T12:00:00.000Z',
  });

  it('counts only reservations that were paid in the gross value', () => {
    const totals = summarizeReservations([
      row('confirmed', true, 10000),
      row('cancelled', false, 50000),
      row('cancelled', true, 7000),
      row('pending_payment', false, 9000),
    ]);
    expect(totals.grossCents).toBe(17000);
  });

  it('groups payments by month in São Paulo time', () => {
    expect(saoPauloMonth('2026-12-01T02:30:00.000Z')).toBe('2026-11');
    expect(saoPauloMonth('2026-12-01T03:30:00.000Z')).toBe('2026-12');
  });
});
