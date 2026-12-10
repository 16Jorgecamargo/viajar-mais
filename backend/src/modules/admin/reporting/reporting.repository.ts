import { Injectable } from '@nestjs/common';
import { FinancialReportRow, ReservationKind, ReservationReportRow, ReservationStatus } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { dbDateTimeToIso, localDayStart, periodBounds, toDbDateTime, addDays } from './dates';
import { countedChargeStatuses, countedRefundStatuses, MonthlyRevenueRow } from './metrics';

const reservationJoins = `
  FROM "reservation" r
  LEFT JOIN "accommodation" a ON a."id" = r."accommodation_id"
  LEFT JOIN "experience" e ON e."id" = r."experience_id"`;

const partnerFilter = `(a."partner_id" = ? OR e."partner_id" = ?)`;

function placeholders(values: readonly unknown[]): string {
  return values.map(() => '?').join(', ');
}

interface ScopedSql {
  clause: string;
  params: unknown[];
}

function scope(partnerId: string | undefined, prefix: 'WHERE' | 'AND'): ScopedSql {
  if (!partnerId) return { clause: '', params: [] };
  return { clause: ` ${prefix} ${partnerFilter}`, params: [partnerId, partnerId] };
}

interface RawReservationRow {
  id: string;
  code: string;
  kind: string;
  status: string;
  listingName: string | null;
  partnerName: string | null;
  guestName: string | null;
  guestEmail: string | null;
  checkIn: string | null;
  checkOut: string | null;
  sessionStartsAt: string | null;
  guests: number;
  totalCents: number;
  refundCents: number;
  createdAt: string;
  confirmedAt: string | null;
}

interface RawFinancialRow {
  id: string;
  reference: string;
  reservationCode: string;
  listingName: string | null;
  type: string;
  method: string;
  status: string;
  amountCents: number;
  processedAt: string;
}

@Injectable()
export class ReportingRepository {
  constructor(private readonly dataSource: DataSource) {}

  async reservationStatusTotals(partnerId?: string): Promise<{ status: string; total: number }[]> {
    const scoped = scope(partnerId, 'WHERE');
    return this.dataSource.query(
      `SELECT r."status" AS status, COUNT(*) AS total ${reservationJoins}${scoped.clause} GROUP BY r."status"`,
      scoped.params,
    );
  }

  async lodgingOccupancy(from: string, to: string, partnerId?: string): Promise<{ reserved: number; capacity: number }> {
    const params: unknown[] = [from, to];
    let partnerClause = '';
    if (partnerId) {
      partnerClause = ' AND acc."partner_id" = ?';
      params.push(partnerId);
    }
    const [row] = await this.dataSource.query(
      `SELECT COALESCE(SUM(av."reserved_units"), 0) AS reserved, COALESCE(SUM(av."total_units"), 0) AS capacity
       FROM "availability" av
       JOIN "accommodation_unit" u ON u."id" = av."unit_id"
       JOIN "accommodation" acc ON acc."id" = u."accommodation_id"
       WHERE av."date" >= ? AND av."date" <= ? AND av."closed" = 0 AND u."active" = 1
         AND acc."deleted_at" IS NULL AND acc."status" = 'published'${partnerClause}`,
      params,
    );
    return { reserved: Number(row?.reserved ?? 0), capacity: Number(row?.capacity ?? 0) };
  }

  async sessionOccupancy(from: string, to: string, partnerId?: string): Promise<{ reserved: number; capacity: number }> {
    const params: unknown[] = [toDbDateTime(localDayStart(from)), toDbDateTime(localDayStart(addDays(to, 1)))];
    let partnerClause = '';
    if (partnerId) {
      partnerClause = ' AND ex."partner_id" = ?';
      params.push(partnerId);
    }
    const [row] = await this.dataSource.query(
      `SELECT COALESCE(SUM(s."reserved_seats"), 0) AS reserved, COALESCE(SUM(s."capacity"), 0) AS capacity
       FROM "experience_session" s
       JOIN "experience" ex ON ex."id" = s."experience_id"
       WHERE s."starts_at" >= ? AND s."starts_at" < ? AND s."status" = 'open'
         AND ex."deleted_at" IS NULL AND ex."status" = 'published'${partnerClause}`,
      params,
    );
    return { reserved: Number(row?.reserved ?? 0), capacity: Number(row?.capacity ?? 0) };
  }

  async monthlyRevenue(sinceMonth: string | null, partnerId?: string): Promise<MonthlyRevenueRow[]> {
    const params: unknown[] = [...countedChargeStatuses, ...countedRefundStatuses];
    let sinceClause = '';
    if (sinceMonth) {
      sinceClause = ` AND substr(datetime(pt."processed_at", '-3 hours'), 1, 7) >= ?`;
      params.push(sinceMonth);
    }
    const scoped = scope(partnerId, 'AND');
    params.push(...scoped.params);
    const rows: { month: string; type: string; amount: number }[] = await this.dataSource.query(
      `SELECT substr(datetime(pt."processed_at", '-3 hours'), 1, 7) AS month, pt."type" AS type, COALESCE(SUM(pt."amount_cents"), 0) AS amount
       FROM "payment_transaction" pt
       JOIN "reservation" r ON r."id" = pt."reservation_id"
       LEFT JOIN "accommodation" a ON a."id" = r."accommodation_id"
       LEFT JOIN "experience" e ON e."id" = r."experience_id"
       WHERE ((pt."type" = 'charge' AND pt."status" IN (${placeholders(countedChargeStatuses)}))
           OR (pt."type" = 'refund' AND pt."status" IN (${placeholders(countedRefundStatuses)})))${sinceClause}${scoped.clause}
       GROUP BY month, pt."type"`,
      params,
    );
    return rows.map((row) => ({ month: row.month, type: row.type, amount: Number(row.amount) }));
  }

  async revenueTotals(partnerId?: string): Promise<{ chargesCents: number; refundsCents: number }> {
    const rows = await this.monthlyRevenue(null, partnerId);
    const chargesCents = rows.filter((row) => row.type === 'charge').reduce((total, row) => total + row.amount, 0);
    const refundsCents = rows.filter((row) => row.type === 'refund').reduce((total, row) => total + row.amount, 0);
    return { chargesCents, refundsCents };
  }

  async reservationRows(from: string, to: string, partnerId?: string): Promise<ReservationReportRow[]> {
    const bounds = periodBounds(from, to);
    const scoped = scope(partnerId, 'AND');
    const rows: RawReservationRow[] = await this.dataSource.query(
      `SELECT r."id" AS id, r."code" AS code, r."kind" AS kind, r."status" AS status,
              COALESCE(a."name", e."name") AS listingName,
              COALESCE(pa."trade_name", pe."trade_name") AS partnerName,
              u."name" AS guestName, u."email" AS guestEmail,
              r."check_in" AS checkIn, r."check_out" AS checkOut,
              (SELECT MIN(s."starts_at") FROM "reservation_item" ri JOIN "experience_session" s ON s."id" = ri."session_id" WHERE ri."reservation_id" = r."id") AS sessionStartsAt,
              r."guests" AS guests, r."total_cents" AS totalCents, r."refund_cents" AS refundCents, r."created_at" AS createdAt,
              r."confirmed_at" AS confirmedAt
       ${reservationJoins}
       LEFT JOIN "partner_profile" pa ON pa."id" = a."partner_id"
       LEFT JOIN "partner_profile" pe ON pe."id" = e."partner_id"
       JOIN "user" u ON u."id" = r."user_id"
       WHERE r."created_at" >= ? AND r."created_at" < ?${scoped.clause}
       ORDER BY r."created_at" ASC, r."code" ASC`,
      [bounds.start, bounds.end, ...scoped.params],
    );
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      kind: row.kind as ReservationKind,
      status: row.status as ReservationStatus,
      listingName: row.listingName ?? '',
      partnerName: row.partnerName ?? '',
      guestName: row.guestName ?? '',
      guestEmail: row.guestEmail,
      serviceDate: row.kind === 'lodging' ? row.checkIn : dbDateTimeToIso(row.sessionStartsAt),
      checkOut: row.checkOut,
      guests: Number(row.guests),
      totalCents: Number(row.totalCents),
      refundCents: Number(row.refundCents),
      paid: row.confirmedAt !== null && row.confirmedAt !== undefined,
      createdAt: dbDateTimeToIso(row.createdAt) ?? row.createdAt,
    }));
  }

  async financialRows(from: string, to: string, partnerId?: string): Promise<FinancialReportRow[]> {
    const bounds = periodBounds(from, to);
    const scoped = scope(partnerId, 'AND');
    const rows: RawFinancialRow[] = await this.dataSource.query(
      `SELECT pt."id" AS id, pt."reference" AS reference, r."code" AS reservationCode,
              COALESCE(a."name", e."name") AS listingName, pt."type" AS type, pt."method" AS method,
              pt."status" AS status, pt."amount_cents" AS amountCents, pt."processed_at" AS processedAt
       FROM "payment_transaction" pt
       JOIN "reservation" r ON r."id" = pt."reservation_id"
       LEFT JOIN "accommodation" a ON a."id" = r."accommodation_id"
       LEFT JOIN "experience" e ON e."id" = r."experience_id"
       WHERE pt."processed_at" >= ? AND pt."processed_at" < ?${scoped.clause}
       ORDER BY pt."processed_at" ASC, pt."reference" ASC`,
      [bounds.start, bounds.end, ...scoped.params],
    );
    return rows.map((row) => ({
      id: row.id,
      reference: row.reference,
      reservationCode: row.reservationCode,
      listingName: row.listingName ?? '',
      type: row.type === 'refund' ? 'refund' : 'charge',
      method: row.method,
      status: row.status,
      amountCents: Number(row.amountCents),
      processedAt: dbDateTimeToIso(row.processedAt) ?? row.processedAt,
    }));
  }
}
