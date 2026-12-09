"use client";

import type { ReservationStatus } from "@viajar/contracts";
import { useState } from "react";
import { artAssets } from "@/components/art/assets";
import { AnimatedList } from "@/components/motion/animated-list";
import { Avatar } from "@/components/ui/avatar";
import { Badge, ListingStatusBadge, ReservationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardMedia, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { RatingStars } from "@/components/ui/rating-stars";
import { Skeleton, SkeletonCard, SkeletonText } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { formatCents, formatDate } from "@/lib/format";
import { GuideSection } from "./section";

interface SampleRow {
  code: string;
  guest: string;
  checkIn: string;
  totalCents: number;
  status: ReservationStatus;
}

const sampleRows: SampleRow[] = [
  { code: "VJ-EXEMPLO-1", guest: "Exemplo de hóspede", checkIn: "2027-01-14", totalCents: 84000, status: "confirmed" },
  { code: "VJ-EXEMPLO-2", guest: "Exemplo de hóspede", checkIn: "2027-02-02", totalCents: 129900, status: "pending_payment" },
  { code: "VJ-EXEMPLO-3", guest: "Exemplo de hóspede", checkIn: "2026-11-20", totalCents: 45000, status: "completed" },
  { code: "VJ-EXEMPLO-4", guest: "Exemplo de hóspede", checkIn: "2026-12-30", totalCents: 61000, status: "cancelled" },
];

const columns: DataTableColumn<SampleRow>[] = [
  { id: "code", header: "Código", cell: (row) => <span className="font-semibold text-forest-900">{row.code}</span>, sortable: true },
  { id: "guest", header: "Hóspede", cell: (row) => row.guest },
  { id: "checkIn", header: "Entrada", cell: (row) => formatDate(row.checkIn), sortable: true },
  { id: "status", header: "Situação", cell: (row) => <ReservationStatusBadge status={row.status} /> },
  { id: "total", header: "Total", cell: (row) => formatCents(row.totalCents), align: "end" },
];

const filterSamples = [
  { id: "trilha", label: "Trilha do Pico Paraná", kind: "aventura" },
  { id: "trem", label: "Trem da Serra do Mar", kind: "cultura" },
  { id: "barreado", label: "Almoço de barreado", kind: "gastronomia" },
  { id: "rafting", label: "Rafting em Tibagi", kind: "aventura" },
  { id: "museu", label: "Museu Oscar Niemeyer", kind: "cultura" },
];

const kinds = ["todas", "aventura", "cultura", "gastronomia"] as const;

export function DataSection() {
  const [page, setPage] = useState(3);
  const [sort, setSort] = useState<DataTableSort>({ columnId: "checkIn", direction: "asc" });
  const [kind, setKind] = useState<(typeof kinds)[number]>("todas");
  const filtered = kind === "todas" ? filterSamples : filterSamples.filter((item) => item.kind === kind);
  return (
    <>
      <GuideSection id="selos" title="Selos de situação" description="Cada situação de reserva, anúncio e pagamento tem um tom fixo.">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {(["pending_payment", "confirmed", "completed", "cancelled"] as const).map((status) => (
              <ReservationStatusBadge key={status} status={status} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(["draft", "pending_review", "published", "rejected", "suspended"] as const).map((status) => (
              <ListingStatusBadge key={status} status={status} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="forest">Araucária</Badge>
            <Badge tone="clay">Promoção</Badge>
            <Badge tone="info">Novo destino</Badge>
          </div>
        </div>
      </GuideSection>

      <GuideSection id="cartoes" title="Cartões" description="Papel com leve relevo; imagem com borda recortada. Cartões clicáveis sobem 3 px no hover.">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Card interactive>
            <CardMedia src="/assets/images/journey/stay-araucaria-chalet.webp" alt="Ilustração de chalé entre araucárias">
              <Badge tone="clay" className="absolute left-3 top-3">
                Exemplo
              </Badge>
            </CardMedia>
            <CardHeader>
              <CardTitle>Chalé das Araucárias</CardTitle>
              <CardDescription>General Carneiro, Sul do Paraná</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <RatingStars value={4.7} count={128} />
              <span className="font-semibold text-forest-900">{formatCents(42000)}</span>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Próxima viagem</CardTitle>
              <CardDescription>Cartão de conteúdo sem imagem</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-ink-soft">Use para resumos, avisos e blocos de painel.</p>
            </CardContent>
            <CardFooter>
              <Button size="sm" variant="secondary">
                Ver reserva
              </Button>
            </CardFooter>
          </Card>
          <SkeletonCard />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Avatar name="Ana Paula Ribeiro" size="lg" />
            <Avatar name="Tiago" size="md" />
            <Avatar name="Viajante" size="sm" />
          </div>
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-1/2" />
            <SkeletonText lines={3} />
          </div>
          <div className="flex flex-col gap-2">
            <RatingStars value={3.5} size="md" />
            <RatingStars value={5} count={1} />
          </div>
        </div>
      </GuideSection>

      <GuideSection id="tabela" title="Tabela, paginação e etapas" description="Linhas de exemplo marcadas como tal. A tabela rola na horizontal em telas pequenas.">
        <div className="flex flex-col gap-8">
          <DataTable caption="Reservas de exemplo" showCaption columns={columns} rows={sampleRows} getRowId={(row) => row.code} sort={sort} onSortChange={setSort} />
          <div className="grid gap-6 lg:grid-cols-2">
            <DataTable caption="Carregando" showCaption columns={columns} rows={[]} getRowId={(row) => row.code} loading loadingRows={3} />
            <DataTable
              caption="Sem resultados"
              showCaption
              columns={columns}
              rows={[]}
              getRowId={(row) => row.code}
              empty={<EmptyState compact title="Nenhuma reserva neste período" description="Mude as datas do filtro para ver outras reservas." />}
            />
          </div>
          <Pagination page={page} totalPages={12} onPageChange={setPage} />
          <Stepper
            current={1}
            steps={[
              { id: "review", label: "Revisar", description: "Datas e hóspedes" },
              { id: "pay", label: "Pagamento", description: "Simulado" },
              { id: "done", label: "Confirmação", description: "Comprovante" },
            ]}
          />
        </div>
      </GuideSection>

      <GuideSection id="filtros" title="Transição de filtros" description="Itens entram e saem com animação de layout; com movimento reduzido, a troca é imediata.">
        <div className="flex flex-wrap gap-2">
          {kinds.map((value) => (
            <Button key={value} size="sm" variant={kind === value ? "secondary" : "paper"} aria-pressed={kind === value} onClick={() => setKind(value)}>
              {value.charAt(0).toUpperCase() + value.slice(1)}
            </Button>
          ))}
        </div>
        <AnimatedList
          items={filtered}
          getKey={(item) => item.id}
          className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          renderItem={(item) => (
            <div className="paper-light flex items-center gap-3 rounded-field border border-cream-500 p-3 shadow-[var(--shadow-paper)]">
              <img src={artAssets.pin} alt="" aria-hidden="true" className="h-8 w-auto" />
              <span className="font-medium text-forest-900">{item.label}</span>
            </div>
          )}
        />
      </GuideSection>
    </>
  );
}
