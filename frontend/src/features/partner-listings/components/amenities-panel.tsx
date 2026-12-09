"use client";

import type { PartnerAccommodation } from "@viajar/contracts";
import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
import { useAmenitiesQuery, useSetAmenitiesMutation } from "../hooks";

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

export function AmenitiesPanel({ accommodation }: { accommodation: PartnerAccommodation }) {
  const query = useAmenitiesQuery();
  const save = useSetAmenitiesMutation(accommodation.id);
  const saved = useMemo(() => new Set(accommodation.amenities.map((amenity) => amenity.id)), [accommodation.amenities]);
  const [selected, setSelected] = useState<Set<string>>(saved);
  const dirty = !sameSet(selected, saved);

  if (query.isPending) {
    return (
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {Array.from({ length: 9 }, (_, index) => (
          <Skeleton key={index} className="h-12 rounded-field" />
        ))}
      </div>
    );
  }
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} compact />;
  const amenities = query.data.data;
  if (amenities.length === 0) {
    return <EmptyState compact title="Nenhuma comodidade cadastrada" description="A equipe Viajar+ ainda não cadastrou a lista de comodidades." />;
  }

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-soft">Marque o que o hóspede encontra no estabelecimento. As comodidades viram filtros na busca.</p>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {amenities.map((amenity) => {
          const checked = selected.has(amenity.id);
          return (
            <li key={amenity.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(amenity.id)}
                className={cn(
                  "flex h-12 w-full items-center gap-3 rounded-field border px-4 text-left font-medium transition-colors",
                  checked ? "border-moss-600 bg-moss-100 text-moss-800" : "border-cream-500 bg-cream-50 text-ink-soft hover:border-cream-600 hover:bg-cream-100",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-[0.4rem] border-[1.5px] transition-colors",
                    checked ? "border-moss-700 bg-moss-600 text-white" : "border-cream-600 bg-cream-50",
                  )}
                >
                  {checked ? <Check strokeWidth={3} className="size-3.5" /> : null}
                </span>
                <span className="truncate">{amenity.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col-reverse gap-3 border-t border-dashed border-cream-500 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
          {selected.size > 0 ? `${pluralize(selected.size, "comodidade marcada", "comodidades marcadas")}` : "Nenhuma comodidade marcada"}
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {dirty ? (
            <Button variant="ghost" onClick={() => setSelected(saved)} disabled={save.isPending}>
              Desfazer
            </Button>
          ) : null}
          <Button
            disabled={!dirty}
            loading={save.isPending}
            loadingText="Salvando…"
            onClick={() =>
              save.mutate([...selected], {
                onSuccess: (result) => {
                  setSelected(new Set(result.amenities.map((amenity) => amenity.id)));
                  toast.success("Comodidades salvas.");
                },
              })
            }
          >
            Salvar comodidades
          </Button>
        </div>
      </div>
    </div>
  );
}
