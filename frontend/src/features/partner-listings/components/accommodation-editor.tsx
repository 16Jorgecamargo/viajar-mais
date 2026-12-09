"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { PartnerAccommodation } from "@viajar/contracts";
import { toast } from "sonner";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { useAccommodationQuery, useUpdateAccommodationMutation } from "../hooks";
import { AccommodationForm } from "./accommodation-form";
import { AmenitiesPanel } from "./amenities-panel";
import { EditorError, EditorSkeleton } from "./editor-states";
import { ListingStatusPanel } from "./listing-status-panel";
import { ListingSubnav } from "./listing-subnav";
import { PhotoManager } from "./photo-manager";

type EditorTab = "dados" | "comodidades" | "fotos";
const tabs: EditorTab[] = ["dados", "comodidades", "fotos"];

function readTab(value: string | null): EditorTab {
  return tabs.includes(value as EditorTab) ? (value as EditorTab) : "dados";
}

export function AccommodationBreadcrumb({ name, id }: { name: string; id?: string }) {
  return (
    <nav aria-label="Trilha">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/parceiro/hospedagens" className="underline decoration-cream-600 underline-offset-4 hover:text-forest-900">
            Hospedagens
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        {id ? (
          <li>
            <Link href={`/parceiro/hospedagens/${id}`} className="underline decoration-cream-600 underline-offset-4 hover:text-forest-900">
              {name}
            </Link>
          </li>
        ) : (
          <li aria-current="page">{name}</li>
        )}
      </ol>
    </nav>
  );
}

export function accommodationSubnav(accommodation: PartnerAccommodation) {
  const base = `/parceiro/hospedagens/${accommodation.id}`;
  return [
    { id: "dados", label: "Dados", href: base },
    { id: "comodidades", label: "Comodidades", href: `${base}?aba=comodidades`, count: accommodation.amenities.length },
    { id: "fotos", label: "Fotos", href: `${base}?aba=fotos`, count: accommodation.photos.length },
    { id: "acomodacoes", label: "Acomodações", href: `${base}/acomodacoes`, count: accommodation.units.length },
  ];
}

export function AccommodationEditor({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = readTab(searchParams.get("aba"));
  const query = useAccommodationQuery(id);
  const update = useUpdateAccommodationMutation(id);

  if (query.isPending) return <EditorSkeleton />;
  if (query.isError) return <EditorError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} listHref="/parceiro/hospedagens" noun="Hospedagem" />;
  const accommodation = query.data;
  const goTo = (next: EditorTab) => router.replace(next === "dados" ? pathname : `${pathname}?aba=${next}`, { scroll: false });

  const checklist = [
    { id: "data", label: "Dados, regras e política", done: true, required: true, onSelect: () => goTo("dados") },
    { id: "amenities", label: "Comodidades marcadas", done: accommodation.amenities.length > 0, required: false, onSelect: () => goTo("comodidades") },
    { id: "photos", label: "Fotos do estabelecimento", done: accommodation.photos.length > 0, required: false, onSelect: () => goTo("fotos") },
    {
      id: "units",
      label: "Pelo menos uma acomodação ativa",
      done: accommodation.units.some((unit) => unit.active),
      required: true,
      onSelect: () => router.push(`/parceiro/hospedagens/${id}/acomodacoes`),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        breadcrumb={<AccommodationBreadcrumb name={accommodation.name} />}
        title={accommodation.name}
        description={`${accommodation.category.name} em ${accommodation.destination.name} · ${accommodation.region.name}`}
      />
      <ListingSubnav items={accommodationSubnav(accommodation)} active={tab} label="Seções da hospedagem" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="paper-light rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6" aria-label={tab === "dados" ? "Dados" : tab === "comodidades" ? "Comodidades" : "Fotos"}>
          {tab === "dados" ? (
            <AccommodationForm
              key={accommodation.updatedAt}
              accommodation={accommodation}
              submitLabel="Salvar alterações"
              pendingLabel="Salvando…"
              pending={update.isPending}
              onSubmit={(values, handlers) =>
                update.mutate(values, {
                  onSuccess: (saved) => {
                    handlers.onSuccess(saved);
                    toast.success("Dados da hospedagem salvos.");
                  },
                  onError: handlers.onError,
                })
              }
            />
          ) : null}
          {tab === "comodidades" ? <AmenitiesPanel key={accommodation.amenities.map((item) => item.id).join()} accommodation={accommodation} /> : null}
          {tab === "fotos" ? <PhotoManager kind="accommodation" listingId={accommodation.id} /> : null}
        </section>
        <ListingStatusPanel
          kind="accommodation"
          listingId={accommodation.id}
          name={accommodation.name}
          status={accommodation.status}
          rejectionReason={accommodation.rejectionReason}
          checklist={checklist}
          listHref="/parceiro/hospedagens"
        />
      </div>
    </div>
  );
}
