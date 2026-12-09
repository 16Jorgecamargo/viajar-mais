"use client";

import type { ListingStatus } from "@viajar/contracts";
import { listingStatuses } from "@viajar/contracts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type ListingStatusFilterValue = ListingStatus | "all";

const labels: Record<ListingStatusFilterValue, string> = {
  all: "Todos",
  draft: "Rascunhos",
  pending_review: "Em análise",
  published: "Publicados",
  rejected: "Recusados",
  suspended: "Suspensos",
};

export function readListingStatus(value: string | null): ListingStatusFilterValue {
  return (listingStatuses as readonly string[]).includes(value ?? "") ? (value as ListingStatus) : "all";
}

export function ListingStatusFilter({ value, onChange }: { value: ListingStatusFilterValue; onChange: (value: ListingStatusFilterValue) => void }) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as ListingStatusFilterValue)}>
      <TabsList aria-label="Filtrar por situação" className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(["all", ...listingStatuses] as ListingStatusFilterValue[]).map((status) => (
          <TabsTrigger key={status} value={status}>
            {labels[status]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
