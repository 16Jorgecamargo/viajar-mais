import { HttpStatus, Injectable } from '@nestjs/common';
import {
  PartnerDashboard,
  PartnerKind,
  PartnerProfile as PartnerProfileView,
  PartnerReport,
  ReservationKind,
  ReservationStatus,
  UpdatePartnerProfileInput,
} from '@viajar/contracts';
import { DomainException } from '../../common/errors/domain.exception';
import { assertReportRange } from '../admin/admin-reports.service';
import { addDays, dbDateTimeToIso, lastMonths, localToday, occupancyRanges, periodBounds } from '../admin/reporting/dates';
import {
  buildOccupancyWindow,
  buildStatusCounts,
  fillMonthlyRevenue,
  firstName,
  summarizeFinancial,
  summarizeReservations,
} from '../admin/reporting/metrics';
import { ReportingRepository } from '../admin/reporting/reporting.repository';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { toPartnerView } from '../partners/partners.service';
import { PartnerDashboardRepository, UpcomingRow } from './partner-dashboard.repository';

const REVENUE_MONTHS = 6;
const UPCOMING_DAYS = 7;
const RECENT_REVIEWS = 5;

function toUpcoming(row: UpcomingRow) {
  return {
    reservationId: row.reservationId,
    code: row.code,
    kind: row.kind as ReservationKind,
    status: row.status as ReservationStatus,
    listingName: row.listingName,
    guestName: firstName(row.guestName),
    startsAt: row.kind === 'lodging' ? row.startsAt : (dbDateTimeToIso(row.startsAt) ?? row.startsAt),
    guests: Number(row.guests),
  };
}

@Injectable()
export class PartnerDashboardService {
  constructor(
    private readonly dashboardRepository: PartnerDashboardRepository,
    private readonly reportingRepository: ReportingRepository,
  ) {}

  async profile(userId: string): Promise<PartnerProfileView> {
    return toPartnerView(await this.approvedPartner(userId));
  }

  async updateProfile(userId: string, input: UpdatePartnerProfileInput): Promise<PartnerProfileView> {
    const partner = await this.approvedPartner(userId);
    const changes: Partial<Pick<PartnerProfile, 'tradeName' | 'phone' | 'description'>> = {};
    if (input.tradeName !== undefined) changes.tradeName = input.tradeName;
    if (input.phone !== undefined) changes.phone = input.phone;
    if (input.description !== undefined) changes.description = input.description;
    await this.dashboardRepository.updateProfile(partner.id, changes);
    return this.profile(userId);
  }

  async dashboard(userId: string, now: Date = new Date()): Promise<PartnerDashboard> {
    const partner = await this.approvedPartner(userId);
    const today = localToday(now);
    const ranges = occupancyRanges(today);
    const months = lastMonths(REVENUE_MONTHS, now);
    const upcomingTo = addDays(today, UPCOMING_DAYS);
    const sessionBounds = periodBounds(today, upcomingTo);
    const [listings, statusTotals, lodgingNext, lodgingLast, sessionNext, sessionLast, monthly, stays, sessions, reviews, rating] =
      await Promise.all([
        this.dashboardRepository.listingCounts(partner.id),
        this.reportingRepository.reservationStatusTotals(partner.id),
        this.reportingRepository.lodgingOccupancy(ranges.next30Days.from, ranges.next30Days.to, partner.id),
        this.reportingRepository.lodgingOccupancy(ranges.last30Days.from, ranges.last30Days.to, partner.id),
        this.reportingRepository.sessionOccupancy(ranges.next30Days.from, ranges.next30Days.to, partner.id),
        this.reportingRepository.sessionOccupancy(ranges.last30Days.from, ranges.last30Days.to, partner.id),
        this.reportingRepository.monthlyRevenue(months[0], partner.id),
        this.dashboardRepository.upcomingStays(partner.id, today, upcomingTo),
        this.dashboardRepository.upcomingSessions(partner.id, sessionBounds.start, sessionBounds.end),
        this.dashboardRepository.recentReviews(partner.id, RECENT_REVIEWS),
        this.dashboardRepository.rating(partner.id),
      ]);
    const byMonth = fillMonthlyRevenue(months, monthly);
    const upcoming = [...stays, ...sessions].map(toUpcoming).sort((first, second) => first.startsAt.localeCompare(second.startsAt));
    return {
      partner: { id: partner.id, tradeName: partner.tradeName, kind: partner.kind as PartnerKind },
      listings,
      lodgingOccupancy: {
        next30Days: buildOccupancyWindow(ranges.next30Days.from, ranges.next30Days.to, lodgingNext.reserved, lodgingNext.capacity),
        last30Days: buildOccupancyWindow(ranges.last30Days.from, ranges.last30Days.to, lodgingLast.reserved, lodgingLast.capacity),
      },
      sessionOccupancy: {
        next30Days: buildOccupancyWindow(ranges.next30Days.from, ranges.next30Days.to, sessionNext.reserved, sessionNext.capacity),
        last30Days: buildOccupancyWindow(ranges.last30Days.from, ranges.last30Days.to, sessionLast.reserved, sessionLast.capacity),
      },
      reservations: buildStatusCounts(statusTotals),
      revenue: {
        last6MonthsNetCents: byMonth.reduce((total, month) => total + month.netCents, 0),
        byMonth,
      },
      upcoming,
      recentReviews: reviews.map((review) => ({
        id: review.id,
        rating: Number(review.rating),
        title: review.title,
        comment: review.comment,
        authorFirstName: firstName(review.authorName),
        listingName: review.listingName,
        partnerReply: review.partnerReply,
        createdAt: dbDateTimeToIso(review.createdAt) ?? review.createdAt,
      })),
      rating,
    };
  }

  async report(userId: string, from: string, to: string): Promise<PartnerReport> {
    assertReportRange(from, to);
    const partner = await this.approvedPartner(userId);
    const [rows, transactions] = await Promise.all([
      this.reportingRepository.reservationRows(from, to, partner.id),
      this.reportingRepository.financialRows(from, to, partner.id),
    ]);
    const reservationTotals = summarizeReservations(rows);
    const financialTotals = summarizeFinancial(transactions);
    return {
      from,
      to,
      rows: rows.map((row) => ({ ...row, guestEmail: null })),
      totals: {
        ...reservationTotals,
        chargesCents: financialTotals.chargesCents,
        refundsCents: financialTotals.refundsCents,
        netCents: financialTotals.netCents,
      },
    };
  }

  private async approvedPartner(userId: string): Promise<PartnerProfile> {
    const partner = await this.dashboardRepository.findPartnerByUser(userId);
    if (!partner || partner.status !== 'approved') {
      throw new DomainException(
        'PARTNER_NOT_APPROVED',
        'Seu acesso de parceiro ainda não está liberado.',
        HttpStatus.FORBIDDEN,
      );
    }
    return partner;
  }
}
