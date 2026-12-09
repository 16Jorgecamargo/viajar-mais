"use client";

import type { ListingStatus } from "@viajar/contracts";
import { CalendarClock, Pencil } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatCents, pluralize } from "@/lib/format";
import { useExperiencesQuery } from "../hooks";
import { ListingListScreen, type ListingRowData } from "./listing-list-screen";

const PAGE_SIZE = 10;

function useExperienceListing({ status, page }: { status: ListingStatus | undefined; page: number }) {
  const query = useExperiencesQuery({ status, page, pageSize: PAGE_SIZE });
  const rows: ListingRowData[] = (query.data?.data ?? []).map((item) => ({
    id: item.id,
    href: `/parceiro/experiencias/${item.id}`,
    name: item.name,
    status: item.status,
    rejectionReason: item.rejectionReason,
    coverPhoto: item.coverPhoto,
    subtitle: `${item.category.name} em ${item.destination.name}`,
    ratingAvg: item.ratingAvg,
    ratingCount: item.ratingCount,
    updatedAt: item.updatedAt,
    facts: [
      `${formatCents(item.pricePerPersonCents)} por pessoa`,
      <span key="sessions" className="inline-flex items-center gap-1">
        <CalendarClock aria-hidden="true" className="size-3.5" />
        {item.upcomingSessions > 0 ? pluralize(item.upcomingSessions, "sessão futura", "sessões futuras") : "Sem sessões futuras"}
      </span>,
    ],
    actions: (
      <>
        <Link href={`/parceiro/experiencias/${item.id}`} className={buttonVariants({ variant: "paper", size: "sm" })} aria-label={`Editar ${item.name}`}>
          <Pencil aria-hidden="true" />
          Editar
        </Link>
        <Link href={`/parceiro/experiencias/${item.id}/sessoes`} className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label={`Sessões de ${item.name}`}>
          <CalendarClock aria-hidden="true" />
          Sessões
        </Link>
      </>
    ),
  }));
  return { ...query, rows };
}

export function ExperienceList() {
  return (
    <ListingListScreen
      nounSingular="experiência"
      nounPlural="experiências"
      newHref="/parceiro/experiencias/novo"
      newLabel="Cadastrar experiência"
      emptyTitle="Nenhuma experiência cadastrada"
      emptyDescription="Descreva o passeio, o ponto de encontro e o preço por pessoa. Depois adicione fotos, crie as sessões e envie para análise."
      useListing={useExperienceListing}
    />
  );
}
