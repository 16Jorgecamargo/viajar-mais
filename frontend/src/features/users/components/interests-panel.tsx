"use client";

import type { CategoryScope, InterestCategory } from "@viajar/contracts";
import { Check, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-field";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { useCategoryCatalogQuery, useInterestsQuery, useReplaceInterestsMutation } from "../hooks";

const MAX_INTERESTS = 30;

const scopeLabels: Record<CategoryScope, string> = {
  destination: "Estilos de destino",
  accommodation: "Tipos de hospedagem",
  experience: "Experiências",
};

const scopeOrder: CategoryScope[] = ["destination", "accommodation", "experience"];

function groupByScope(categories: InterestCategory[]) {
  return scopeOrder
    .map((scope) => ({ scope, items: categories.filter((category) => category.scope === scope).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")) }))
    .filter((group) => group.items.length > 0);
}

function InterestChip({ category, selected, onToggle, disabled, mode }: { category: InterestCategory; selected: boolean; onToggle: () => void; disabled?: boolean; mode: "toggle" | "remove" }) {
  const Icon = mode === "remove" ? X : selected ? Check : Plus;
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={mode === "toggle" ? selected : undefined}
      aria-label={mode === "remove" ? `Remover ${category.name}` : undefined}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-pill border px-4 text-[0.98rem] font-medium transition-[background-color,border-color,color,transform] active:translate-y-px disabled:opacity-55",
        selected
          ? "relief-moss border-moss-700 text-white shadow-[var(--shadow-bevel-moss),0_2px_4px_rgb(30_50_6/0.3)]"
          : "border-cream-500 bg-cream-50 text-forest-900 hover:border-moss-600 hover:bg-moss-100",
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {category.name}
    </button>
  );
}

function InterestsSkeleton() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {[28, 36, 24, 32, 26].map((width) => (
        <Skeleton key={width} className="h-10 rounded-pill" style={{ width: `${width * 0.25}rem` }} />
      ))}
    </div>
  );
}

function CatalogPicker({ catalog, saved }: { catalog: InterestCategory[]; saved: InterestCategory[] }) {
  const replace = useReplaceInterestsMutation();
  const savedIds = useMemo(() => new Set(saved.map((item) => item.id)), [saved]);
  const [selected, setSelected] = useState<Set<string>>(savedIds);
  const [error, setError] = useState<string | null>(null);
  const dirty = selected.size !== savedIds.size || [...selected].some((id) => !savedIds.has(id));

  const toggle = (id: string) => {
    setError(null);
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size >= MAX_INTERESTS) setError(`Escolha no máximo ${MAX_INTERESTS} interesses.`);
      else next.add(id);
      return next;
    });
  };

  const save = () => {
    replace.mutate(
      { categoryIds: [...selected] },
      {
        onSuccess: () => toast.success("Interesses salvos. Suas recomendações vão refletir as escolhas."),
        onError: (mutationError) => setError(errorMessage(mutationError)),
      },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {groupByScope(catalog).map((group) => (
        <fieldset key={group.scope} className="flex flex-col gap-2.5">
          <legend className="pb-2 text-[0.95rem] font-semibold text-ink-soft">{scopeLabels[group.scope]}</legend>
          <div className="flex flex-wrap gap-2">
            {group.items.map((category) => (
              <InterestChip key={category.id} category={category} mode="toggle" selected={selected.has(category.id)} onToggle={() => toggle(category.id)} disabled={replace.isPending} />
            ))}
          </div>
        </fieldset>
      ))}
      <FormAlert message={error} />
      <div className="flex flex-col-reverse gap-3 border-t border-dashed border-cream-500 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.95rem] text-ink-muted">{selected.size} de {MAX_INTERESTS} escolhidos</p>
        <Button variant="secondary" onClick={save} disabled={!dirty} loading={replace.isPending} loadingText="Salvando…">
          Salvar interesses
        </Button>
      </div>
    </div>
  );
}

function SavedInterests({ saved }: { saved: InterestCategory[] }) {
  const replace = useReplaceInterestsMutation();
  const [error, setError] = useState<string | null>(null);
  const remove = (id: string) => {
    setError(null);
    replace.mutate(
      { categoryIds: saved.filter((item) => item.id !== id).map((item) => item.id) },
      { onSuccess: () => toast.success("Interesse removido."), onError: (mutationError) => setError(errorMessage(mutationError)) },
    );
  };
  if (saved.length === 0) {
    return (
      <EmptyState
        compact
        title="Nenhum interesse salvo"
        description="Os interesses escolhidos no cadastro aparecem aqui e ajudam a montar suas recomendações."
      />
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {groupByScope(saved).map((group) => (
        <div key={group.scope} className="flex flex-col gap-2.5">
          <p className="text-[0.95rem] font-semibold text-ink-soft">{scopeLabels[group.scope]}</p>
          <div className="flex flex-wrap gap-2">
            {group.items.map((category) => (
              <InterestChip key={category.id} category={category} mode="remove" selected onToggle={() => remove(category.id)} disabled={replace.isPending} />
            ))}
          </div>
        </div>
      ))}
      <FormAlert message={error} />
    </div>
  );
}

export function InterestsPanel() {
  const interests = useInterestsQuery();
  const catalog = useCategoryCatalogQuery();
  if (interests.isPending || catalog.isPending) return <InterestsSkeleton />;
  if (interests.isError) return <QueryError compact error={interests.error} onRetry={() => void interests.refetch()} retrying={interests.isFetching} />;
  const saved = interests.data;
  if (catalog.data && catalog.data.length > 0) {
    return <CatalogPicker key={saved.map((item) => item.id).join(",")} catalog={catalog.data} saved={saved} />;
  }
  return <SavedInterests saved={saved} />;
}
