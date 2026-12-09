"use client";

import type { ListingStatus } from "@viajar/contracts";
import { BedDouble, CalendarRange, Pencil } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatCents, pluralize } from "@/lib/format";
import { useAccommodationsQuery } from "../hooks";
import { ListingListScreen, type ListingRowData } from "./listing-list-screen";

const PAGE_SIZE = 10;

function useAccommodationListing({ status, page }: { status: ListingStatus | undefined; page: number }) {
  const query = useAccommodationsQuery({ status, page, pageSize: PAGE_SIZE });
  const rows: ListingRowData[] = (query.data?.data ?? []).map((item) => ({
    id: item.id,
    href: `/parceiro/hospedagens/${item.id}`,
    name: item.name,
    status: item.status,
    rejectionReason: item.rejectionReason,
    coverPhoto: item.coverPhoto,
    subtitle: `${item.category.name} em ${item.destination.name}`,
    ratingAvg: item.ratingAvg,
    ratingCount: item.ratingCount,
    updatedAt: item.updatedAt,
    facts: [
      <span key="units" className="inline-flex items-center gap-1">
        <BedDouble aria-hidden="true" className="size-3.5" />
        {item.unitCount > 0 ? pluralize(item.unitCount, "acomodação", "acomodações") : "Nenhuma acomodação"}
      </span>,
      item.minPriceCents !== null ? `A partir de ${formatCents(item.minPriceCents)} por noite` : "Sem tarifa definida",
    ],
    actions: (
      <>
        <Link href={`/parceiro/hospedagens/${item.id}`} className={buttonVariants({ variant: "paper", size: "sm" })} aria-label={`Editar ${item.name}`}>
          <Pencil aria-hidden="true" />
          Editar
        </Link>
        <Link href={`/parceiro/hospedagens/${item.id}/acomodacoes`} className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label={`Acomodações de ${item.name}`}>
          <CalendarRange aria-hidden="true" />
          Acomodações
        </Link>
      </>
    ),
  }));
  return { ...query, rows };
}

export function AccommodationList() {
  return (
    <ListingListScreen
      nounSingular="hospedagem"
      nounPlural="hospedagens"
      newHref="/parceiro/hospedagens/novo"
      newLabel="Cadastrar hospedagem"
      emptyTitle="Nenhuma hospedagem cadastrada"
      emptyDescription="Comece pelo estabelecimento: nome, destino e regras. Depois cadastre os tipos de acomodação, as fotos e envie para análise."
      useListing={useAccommodationListing}
    />
  );
}
