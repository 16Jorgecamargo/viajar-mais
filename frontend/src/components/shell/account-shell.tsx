"use client";

import type { ReactNode } from "react";
import { DashboardShell } from "./dashboard-shell";
import { accountNav } from "./nav-config";

export function AccountShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell area="account" areaLabel="Minha conta" sections={accountNav}>
      {children}
    </DashboardShell>
  );
}
