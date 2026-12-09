import type { Metadata } from "next";
import { DashboardScreen } from "@/features/partner-dashboard/components/dashboard-screen";

export const metadata: Metadata = { title: "Visão geral" };

export default function PartnerOverviewPage() {
  return <DashboardScreen />;
}
