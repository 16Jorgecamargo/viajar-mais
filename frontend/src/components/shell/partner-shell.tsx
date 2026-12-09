"use client";

import type { ReactNode } from "react";
import { DashboardShell } from "./dashboard-shell";
import { partnerNav } from "./nav-config";

export function PartnerShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell area="partner" areaLabel="Área do parceiro" sections={partnerNav}>
      {children}
    </DashboardShell>
  );
}
