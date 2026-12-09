"use client";

import type { CategoryScope } from "@viajar/contracts";
import type { FieldControlProps } from "@/components/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategoriesQuery } from "../hooks";

interface CategorySelectProps extends FieldControlProps {
  scope: CategoryScope;
  value: string | undefined;
  onChange: (value: string) => void;
}

export function CategorySelect({ scope, value, onChange, ...control }: CategorySelectProps) {
  const query = useCategoriesQuery(scope);
  const categories = query.data?.data ?? [];
  const placeholder = query.isPending ? "Carregando categorias…" : query.isError ? "Não foi possível carregar as categorias" : "Escolha a categoria";
  return (
    <div className="flex flex-col gap-1.5">
      <Select value={value ?? ""} onValueChange={onChange} disabled={query.isPending || query.isError}>
        <SelectTrigger {...control}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {query.isError ? (
        <button type="button" onClick={() => void query.refetch()} className="self-start text-[0.92rem] font-semibold text-petrol-700 underline underline-offset-4">
          Tentar carregar de novo
        </button>
      ) : null}
    </div>
  );
}
