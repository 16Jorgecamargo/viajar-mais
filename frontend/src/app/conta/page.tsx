import type { Metadata } from "next";
import { AccountGreeting } from "@/features/account/components/account-greeting";
import { OverviewGrid } from "@/features/account/components/overview-layout";
import { overviewSections } from "./overview-sections";

export const metadata: Metadata = { title: "Visão geral" };

export default function AccountOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <AccountGreeting />
      <OverviewGrid>
        {overviewSections.map(({ id, Component }) => (
          <Component key={id} />
        ))}
      </OverviewGrid>
    </div>
  );
}
