"use client";

import type { DestinationRef } from "@viajar/contracts";
import { Check, MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { FieldControlProps } from "@/components/ui/form-field";
import { cn } from "@/lib/cn";
import { useDestinationSearchQuery } from "../hooks";

interface DestinationComboboxProps extends FieldControlProps {
  value: DestinationRef | null;
  onChange: (value: DestinationRef | null) => void;
  onBlur?: () => void;
}

function useDebounced(value: string, delay: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function DestinationCombobox({ value, onChange, onBlur, ...control }: DestinationComboboxProps) {
  const listId = useId();
  const [text, setText] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const term = useDebounced(open ? text.trim() : "", 250);
  const query = useDestinationSearchQuery(term === value?.name ? "" : term);
  const results = query.data?.data ?? [];

  const choose = (index: number) => {
    const item = results[index];
    if (!item) return;
    onChange({ id: item.id, slug: item.slug, name: item.name });
    setText(item.name);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((current) => Math.min(current + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
          onBlur?.();
        }
      }}
    >
      <Input
        {...control}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${listId}-${results[active].id}` : undefined}
        value={open ? text : (value?.name ?? "")}
        placeholder="Busque pelo nome da cidade ou atrativo"
        autoComplete="off"
        leading={<MapPin aria-hidden="true" />}
        trailing={query.isFetching && open ? <span className="pr-3"><Spinner /></span> : undefined}
        onFocus={() => {
          if (!open) setText(value?.name ?? "");
          setOpen(true);
        }}
        onChange={(event) => {
          setText(event.target.value);
          setActive(0);
          setOpen(true);
          if (value && event.target.value !== value.name) onChange(null);
        }}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="paper-light absolute inset-x-0 top-[calc(100%+0.4rem)] z-40 max-h-72 overflow-y-auto rounded-field border border-cream-500 p-1.5 shadow-[var(--shadow-float)] scrollbar-thin"
        >
          {query.isError ? (
            <li className="px-3 py-2.5 text-[0.95rem] text-danger-700">Não foi possível buscar destinos. Tente de novo.</li>
          ) : results.length === 0 && !query.isFetching ? (
            <li className="px-3 py-2.5 text-[0.95rem] text-ink-muted">Nenhum destino encontrado para “{text}”.</li>
          ) : (
            results.map((item, index) => (
              <li
                key={item.id}
                id={`${listId}-${item.id}`}
                role="option"
                aria-selected={value?.id === item.id}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-[0.7rem] px-3 py-2",
                  index === active ? "bg-moss-100 text-moss-800" : "text-ink",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="truncate text-[0.88rem] text-ink-muted">
                    {item.municipality} · {item.region.name}
                  </span>
                </span>
                {value?.id === item.id ? <Check aria-hidden="true" className="size-4 text-moss-700" /> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
