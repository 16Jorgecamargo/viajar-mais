"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { fieldBase } from "@/components/ui/field-styles";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/cn";

const ALL = "__all__";

export function FilterBar({ children, className, label = "Filtros" }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div role="search" aria-label={label} className={cn("grid gap-3 rounded-card border border-cream-500/80 bg-cream-100/80 p-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end", className)}>
      {children}
    </div>
  );
}

function FilterLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="text-[0.88rem] text-ink-soft">
      {children}
    </Label>
  );
}

interface SearchFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  transform?: (value: string) => string;
}

export function SearchFilter({ label, value, onChange, placeholder, className, transform }: SearchFilterProps) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value);
  }
  useEffect(() => {
    const next = draft.trim();
    if (next === value) return;
    const handle = window.setTimeout(() => onChange(next), 350);
    return () => window.clearTimeout(handle);
  }, [draft, value, onChange]);
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5 lg:min-w-64 lg:flex-1", className)}>
      <FilterLabel htmlFor={id}>{label}</FilterLabel>
      <Input
        id={id}
        type="search"
        value={draft}
        onChange={(event) => setDraft(transform ? transform(event.target.value) : event.target.value)}
        placeholder={placeholder}
        leading={<Search aria-hidden="true" />}
        className="h-11"
      />
    </div>
  );
}

interface SelectFilterProps<Option extends string> {
  label: string;
  value: Option | "" | undefined;
  onChange: (value: Option | "") => void;
  options: readonly { value: Option; label: string }[];
  allLabel?: string;
  className?: string;
}

export function SelectFilter<Option extends string>({ label, value, onChange, options, allLabel = "Todos", className }: SelectFilterProps<Option>) {
  const id = useId();
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5 lg:w-52", className)}>
      <FilterLabel htmlFor={id}>{label}</FilterLabel>
      <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : (next as Option))}>
        <SelectTrigger id={id} className="h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface PeriodFilterProps {
  from: string;
  to: string;
  onChange: (value: { from: string; to: string }) => void;
  className?: string;
  required?: boolean;
}

export function PeriodFilter({ from, to, onChange, className, required }: PeriodFilterProps) {
  const fromId = useId();
  const toId = useId();
  const invalid = Boolean(from && to && to < from);
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-1.5 sm:col-span-2 lg:col-span-1", className)}>
      <legend className="sr-only">Período</legend>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <FilterLabel htmlFor={fromId}>De</FilterLabel>
          <input
            id={fromId}
            type="date"
            value={from}
            required={required}
            max={to || undefined}
            onChange={(event) => onChange({ from: event.target.value, to })}
            className={cn(fieldBase, "h-11 min-w-0 px-3")}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <FilterLabel htmlFor={toId}>Até</FilterLabel>
          <input
            id={toId}
            type="date"
            value={to}
            required={required}
            min={from || undefined}
            aria-invalid={invalid || undefined}
            onChange={(event) => onChange({ from, to: event.target.value })}
            className={cn(fieldBase, "h-11 min-w-0 px-3")}
          />
        </div>
      </div>
      {invalid ? <p className="text-[0.88rem] font-medium text-danger-600">O fim precisa ser depois do início.</p> : null}
    </fieldset>
  );
}

export function ClearFiltersButton({ onClick, visible }: { onClick: () => void; visible: boolean }) {
  if (!visible) return null;
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="h-11 justify-self-start">
      <X aria-hidden="true" />
      Limpar filtros
    </Button>
  );
}
