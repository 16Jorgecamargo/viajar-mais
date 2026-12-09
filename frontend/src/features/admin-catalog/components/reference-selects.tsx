"use client";

import type { FieldControlProps } from "@/components/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategoriesQuery, useRegionsQuery } from "../hooks";

const NONE = "__none__";

interface RegionSelectProps {
  control: FieldControlProps;
  value: string | undefined;
  onChange: (value: string) => void;
}

export function RegionSelect({ control, value, onChange }: RegionSelectProps) {
  const regions = useRegionsQuery();
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={regions.isPending}>
      <SelectTrigger {...control}>
        <SelectValue placeholder={regions.isError ? "Não foi possível carregar as regiões" : regions.isPending ? "Carregando regiões…" : "Escolha a região"} />
      </SelectTrigger>
      <SelectContent>
        {(regions.data ?? []).map((region) => (
          <SelectItem key={region.code} value={region.code}>
            {region.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface CategorySelectProps {
  control: FieldControlProps;
  value: string | null | undefined;
  onChange: (value: string | null) => void;
}

export function DestinationCategorySelect({ control, value, onChange }: CategorySelectProps) {
  const categories = useCategoriesQuery("destination");
  return (
    <Select value={value ?? NONE} onValueChange={(next) => onChange(next === NONE ? null : next)} disabled={categories.isPending}>
      <SelectTrigger {...control}>
        <SelectValue placeholder="Carregando categorias…" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Sem categoria</SelectItem>
        {(categories.data ?? []).map((category) => (
          <SelectItem key={category.id} value={category.id}>
            {category.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
