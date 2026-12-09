import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PartnerAccessGate } from "@/components/partner/partner-access-gate";
import { PartnerShell } from "@/components/shell/partner-shell";

export const metadata: Metadata = { title: { default: "Área do parceiro", template: "%s | Parceiro | Viajar+" }, robots: { index: false } };

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return (
    <PartnerShell>
      <PartnerAccessGate>{children}</PartnerAccessGate>
    </PartnerShell>
  );
}
