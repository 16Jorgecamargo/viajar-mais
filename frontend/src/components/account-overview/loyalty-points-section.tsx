"use client";

import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { tierMeta } from "@/components/loyalty/tier-meta";
import { TierProgress } from "@/components/loyalty/tier-progress";
import { OverviewSection } from "@/features/account/components/overview-layout";
import { useLoyaltyAccountQuery } from "@/features/loyalty/hooks";
import { formatNumber } from "@/lib/format";

function LoyaltyPointsPreview() {
  const account = useLoyaltyAccountQuery();
  if (account.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (account.isError) return <QueryError compact error={account.error} onRetry={() => void account.refetch()} retrying={account.isFetching} />;
  const data = account.data;
  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-baseline gap-2">
        <span className="font-serif text-[2.4rem] font-bold italic leading-none tabular-nums text-forest-900">{formatNumber(data.balance)}</span>
        <span className="font-semibold text-ink-soft">pontos · {tierMeta[data.tier].label}</span>
      </p>
      <TierProgress account={data} compact />
      <p className="text-[0.92rem] text-ink-muted">
        {data.nextTier && data.pointsToNextTier !== null
          ? `Faltam ${formatNumber(data.pointsToNextTier)} pontos para ${tierMeta[data.nextTier].label}.`
          : "Você está no nível mais alto do programa."}
      </p>
    </div>
  );
}

export function LoyaltyPointsSection() {
  return (
    <OverviewSection id="loyalty-points" title="Seus pontos" description="Viagens concluídas viram descontos." action={{ href: "/conta/fidelidade", label: "Ver benefícios" }} span="half">
      <LoyaltyPointsPreview />
    </OverviewSection>
  );
}
