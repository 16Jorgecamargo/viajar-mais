"use client";

import type { PartnerExperience } from "@viajar/contracts";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { useSessionsQuery } from "@/features/partner-sessions/hooks";
import { formatCents, pluralize, toIsoDate } from "@/lib/format";
import { addDays } from "date-fns";
import { useState } from "react";
import { useExperienceQuery, useUpdateExperienceMutation } from "../hooks";
import { formatDuration } from "../listing-meta";
import { EditorError, EditorSkeleton } from "./editor-states";
import { ExperienceForm } from "./experience-form";
import { ListingStatusPanel } from "./listing-status-panel";
import { ListingSubnav } from "./listing-subnav";
import { PhotoManager } from "./photo-manager";

type EditorTab = "dados" | "fotos";

export function ExperienceBreadcrumb({ name, id }: { name: string; id?: string }) {
  return (
    <nav aria-label="Trilha">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/parceiro/experiencias" className="underline decoration-cream-600 underline-offset-4 hover:text-forest-900">
            Experiências
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        {id ? (
          <li>
            <Link href={`/parceiro/experiencias/${id}`} className="underline decoration-cream-600 underline-offset-4 hover:text-forest-900">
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

export function experienceSubnav(experience: PartnerExperience) {
  const base = `/parceiro/experiencias/${experience.id}`;
  return [
    { id: "dados", label: "Dados", href: base },
    { id: "fotos", label: "Fotos", href: `${base}?aba=fotos`, count: experience.photos.length },
    { id: "sessoes", label: "Sessões", href: `${base}/sessoes` },
  ];
}

export function ExperienceEditor({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab: EditorTab = searchParams.get("aba") === "fotos" ? "fotos" : "dados";
  const query = useExperienceQuery(id);
  const update = useUpdateExperienceMutation(id);
  const [range] = useState(() => ({ from: toIsoDate(new Date()), to: toIsoDate(addDays(new Date(), 60)), status: "open" as const }));
  const sessions = useSessionsQuery(id, range);
  const upcoming = sessions.data?.data.length ?? 0;

  if (query.isPending) return <EditorSkeleton />;
  if (query.isError) return <EditorError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} listHref="/parceiro/experiencias" noun="Experiência" />;
  const experience = query.data;
  const goTo = (next: EditorTab) => router.replace(next === "dados" ? pathname : `${pathname}?aba=${next}`, { scroll: false });

  const checklist = [
    { id: "data", label: "Dados, preço e política", done: true, required: true, onSelect: () => goTo("dados") },
    { id: "photos", label: "Fotos da experiência", done: experience.photos.length > 0, required: false, onSelect: () => goTo("fotos") },
    {
      id: "sessions",
      label: upcoming > 0 ? `${pluralize(upcoming, "sessão", "sessões")} nos próximos 60 dias` : "Sessões com data e horário",
      done: upcoming > 0,
      required: false, onSelect: () => router.push(`/parceiro/experiencias/${id}/sessoes`) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        breadcrumb={<ExperienceBreadcrumb name={experience.name} />}
        title={experience.name}
        description={`${experience.category.name} em ${experience.destination.name} · ${formatDuration(experience.durationMinutes)} · ${formatCents(experience.pricePerPersonCents)} por pessoa`}
      />
      <ListingSubnav items={experienceSubnav(experience)} active={tab} label="Seções da experiência" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="paper-light rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6" aria-label={tab === "dados" ? "Dados" : "Fotos"}>
          {tab === "dados" ? (
            <ExperienceForm
              key={experience.updatedAt}
              experience={experience}
              submitLabel="Salvar alterações"
              pendingLabel="Salvando…"
              pending={update.isPending}
              onSubmit={(values, handlers) =>
                update.mutate(values, {
                  onSuccess: (saved) => {
                    handlers.onSuccess(saved);
                    toast.success("Dados da experiência salvos.");
                  },
                  onError: handlers.onError,
                })
              }
            />
          ) : (
            <PhotoManager kind="experience" listingId={experience.id} />
          )}
        </section>
        <ListingStatusPanel
          kind="experience"
          listingId={experience.id}
          name={experience.name}
          status={experience.status}
          rejectionReason={experience.rejectionReason}
          checklist={checklist}
          listHref="/parceiro/experiencias"
        />
      </div>
    </div>
  );
}
