import type { ComponentType } from "react";
import { NextTripSection } from "@/components/account-overview/next-trip-section";
import { LoyaltyPointsSection } from "@/components/account-overview/loyalty-points-section";
import { RecommendationsSection } from "@/components/account-overview/recommendations-section";
import { PartnerInviteSection } from "@/features/account/components/partner-invite-section";
import { ProfileCompletenessSection } from "@/features/account/components/profile-completeness-section";
import { RecentNotificationsSection } from "@/features/account/components/recent-notifications-section";

export interface OverviewSectionEntry {
  id: string;
  Component: ComponentType;
}

export const overviewSections: OverviewSectionEntry[] = [
  { id: "recent-notifications", Component: RecentNotificationsSection },
  { id: "profile-completeness", Component: ProfileCompletenessSection },
  { id: "partner-invite", Component: PartnerInviteSection },
  { id: "next-trip", Component: NextTripSection },
  { id: "loyalty-points", Component: LoyaltyPointsSection },
  { id: "recommendations", Component: RecommendationsSection },
];
