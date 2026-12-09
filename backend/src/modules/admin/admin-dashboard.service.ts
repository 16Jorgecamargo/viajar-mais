import { Injectable } from '@nestjs/common';
import { AdminDashboard } from '@viajar/contracts';
import { AdminRepository } from './admin.repository';
import { addDays, datesInRange, lastMonths, localToday, occupancyRanges, periodBounds } from './reporting/dates';
import { buildOccupancyWindow, buildStatusCounts, fillMonthlyRevenue } from './reporting/metrics';
import { ReportingRepository } from './reporting/reporting.repository';

const TOP_EXPERIENCES = 5;
const REVENUE_MONTHS = 6;
const SERIES_DAYS = 30;

@Injectable()
export class AdminDashboardService {
  constructor(
    private readonly adminRepository: AdminRepository,
    private readonly reportingRepository: ReportingRepository,
  ) {}

  async dashboard(now: Date = new Date()): Promise<AdminDashboard> {
    const today = localToday(now);
    const ranges = occupancyRanges(today);
    const months = lastMonths(REVENUE_MONTHS, now);
    const seriesFrom = addDays(today, -(SERIES_DAYS - 1));
    const seriesBounds = periodBounds(seriesFrom, today);
    const [users, partners, listings, statusTotals, next, last, topExperiences, monthly, totals, rating, perDay] =
      await Promise.all([
        this.adminRepository.userCounts(),
        this.adminRepository.partnerCounts(),
        this.adminRepository.listingCounts(),
        this.reportingRepository.reservationStatusTotals(),
        this.reportingRepository.lodgingOccupancy(ranges.next30Days.from, ranges.next30Days.to),
        this.reportingRepository.lodgingOccupancy(ranges.last30Days.from, ranges.last30Days.to),
        this.adminRepository.topExperiences(TOP_EXPERIENCES),
        this.reportingRepository.monthlyRevenue(months[0]),
        this.reportingRepository.revenueTotals(),
        this.adminRepository.accommodationRating(),
        this.adminRepository.reservationsPerDay(seriesBounds.start, seriesBounds.end),
      ]);
    const perDayMap = new Map(perDay.map((entry) => [entry.date, entry.count]));
    return {
      generatedAt: now.toISOString(),
      users,
      partners,
      listings,
      reservations: buildStatusCounts(statusTotals),
      occupancy: {
        next30Days: buildOccupancyWindow(ranges.next30Days.from, ranges.next30Days.to, next.reserved, next.capacity),
        last30Days: buildOccupancyWindow(ranges.last30Days.from, ranges.last30Days.to, last.reserved, last.capacity),
      },
      topExperiences,
      revenue: {
        totalNetCents: totals.chargesCents - totals.refundsCents,
        totalChargesCents: totals.chargesCents,
        totalRefundsCents: totals.refundsCents,
        byMonth: fillMonthlyRevenue(months, monthly),
      },
      accommodationRating: rating,
      reservationsPerDay: datesInRange(seriesFrom, today).map((date) => ({ date, count: perDayMap.get(date) ?? 0 })),
    };
  }
}
