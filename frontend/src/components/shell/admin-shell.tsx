"use client";

import type { ReactNode } from "react";
import { DashboardShell } from "./dashboard-shell";
import { adminNav } from "./nav-config";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell area="admin" areaLabel="Administração" sections={adminNav}>
      {children}
    </DashboardShell>
  );
}
