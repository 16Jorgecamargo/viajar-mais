"use client";

import { Check, ChevronDown, MapPinned, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { fieldBase } from "@/components/ui/field-styles";
import type { FieldControlProps } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";
import { useDestinationOptionsQuery } from "../hooks";

export interface DestinationOption {
  id: string;
  name: string;
}

interface DestinationPickerProps extends FieldControlProps {
  value: DestinationOption | null;
  onChange: (value: DestinationOption | null) => void;
}

export function DestinationPicker({ value, onChange, ...control }: DestinationPickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const handle = window.setTimeout(() => setTerm(draft.trim()), 300);
    return () => window.clearTimeout(handle);
  }, [draft]);
  const query = useDestinationOptionsQuery(term);
  const options = query.data?.data ?? [];

  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" {...control} className={cn(fieldBase, "flex h-12 flex-1 items-center gap-3 text-left", !value && "text-ink-muted/80")}>
            <MapPinned aria-hidden="true" className="size-[1.1rem] shrink-0 text-ink-muted" />
            <span className="flex-1 truncate">{value ? value.name : "Nenhum destino vinculado"}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[min(24rem,calc(100vw-2rem))] p-3">
          <Input
            autoFocus
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Buscar destino pelo nome"
            aria-label="Buscar destino"
            leading={<Search aria-hidden="true" />}
            className="h-11"
          />
          <div className="mt-2 max-h-64 overflow-y-auto scrollbar-thin" role="listbox" aria-label="Destinos">
            {query.isPending ? (
              <div className="flex items-center gap-2 px-2 py-3 text-[0.95rem] text-ink-muted">
                <Spinner /> Buscando destinos…
              </div>
            ) : query.isError ? (
              <p className="px-2 py-3 text-[0.95rem] text-danger-700">Não foi possível buscar destinos. Tente outra vez.</p>
            ) : options.length === 0 ? (
              <p className="px-2 py-3 text-[0.95rem] text-ink-muted">Nenhum destino com esse nome.</p>
            ) : (
              options.map((option) => {
                const selected = value?.id === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange({ id: option.id, name: option.name });
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left hover:bg-forest-900/8"
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium text-forest-900">{option.name}</span>
                      <span className="truncate text-[0.88rem] text-ink-muted">{option.region.name}</span>
                    </span>
                    {selected ? <Check aria-hidden="true" className="size-4 text-moss-700" /> : null}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>
      {value ? (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Remover destino vinculado"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-forest-900/8 hover:text-forest-900"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      ) : null}
    </div>
  );
}
