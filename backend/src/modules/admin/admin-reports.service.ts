import { HttpStatus, Injectable } from '@nestjs/common';
import { FinancialReport, MAX_REPORT_DAYS, ReservationReport } from '@viajar/contracts';
import { DomainException } from '../../common/errors/domain.exception';
import { daysBetweenInclusive } from './reporting/dates';
import { revenueByMonthFromRows, summarizeFinancial, summarizeReservations } from './reporting/metrics';
import { ReportingRepository } from './reporting/reporting.repository';

export function assertReportRange(from: string, to: string): void {
  if (to < from || daysBetweenInclusive(from, to) > MAX_REPORT_DAYS) {
    throw new DomainException(
      'INVALID_DATE_RANGE',
      `Escolha um período de até ${MAX_REPORT_DAYS} dias, com o fim depois do início.`,
      HttpStatus.BAD_REQUEST,
    );
  }
}

@Injectable()
export class AdminReportsService {
  constructor(private readonly reportingRepository: ReportingRepository) {}

  async reservations(from: string, to: string): Promise<ReservationReport> {
    assertReportRange(from, to);
    const rows = await this.reportingRepository.reservationRows(from, to);
    return { from, to, rows, totals: summarizeReservations(rows) };
  }

  async financial(from: string, to: string): Promise<FinancialReport> {
    assertReportRange(from, to);
    const rows = await this.reportingRepository.financialRows(from, to);
    return { from, to, rows, totals: summarizeFinancial(rows), byMonth: revenueByMonthFromRows(from, to, rows) };
  }
}
