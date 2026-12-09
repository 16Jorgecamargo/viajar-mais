"use client";

import { MapPin, Search, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { fieldBase } from "@/components/ui/field-styles";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useDestinationQuery, useDestinationsQuery } from "@/features/geo/hooks";

interface DestinationAutocompleteProps {
  id?: string;
  value: string | undefined;
  onChange: (slug: string | undefined) => void;
  placeholder?: string;
}

export function DestinationAutocomplete({ id, value, onChange, placeholder = "Para onde você vai?" }: DestinationAutocompleteProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-options`;
  const selected = useDestinationQuery(value ?? "", undefined, Boolean(value));
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const text = draft ?? (value ? (selected.data?.name ?? "") : "");
  const [active, setActive] = useState(0);
  const debounced = useDebouncedValue(text.trim(), 250);
  const results = useDestinationsQuery({ q: debounced || undefined, pageSize: 8 }, open);
  const options = results.data?.data ?? [];
  const containerRef = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(false);
    setDraft(null);
  }

  function choose(slug: string | undefined) {
    onChange(slug);
    close();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, Math.max(options.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      if (open && options[active]) {
        event.preventDefault();
        choose(options[active].slug);
      }
    } else if (event.key === "Escape") {
      close();
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node | null)) close();
      }}
    >
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-muted">
        <MapPin aria-hidden="true" className="size-[1.1rem]" />
      </span>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? `${listId}-${options[active].slug}` : undefined}
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        onChange={(event) => {
          setDraft(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKey}
        className={cn(fieldBase, "h-12 pl-11", value ? "pr-12" : "pr-4")}
      />
      {value ? (
        <button
          type="button"
          onClick={() => choose(undefined)}
          aria-label="Limpar destino"
          className="absolute inset-y-0 right-1.5 my-auto inline-flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-forest-900/8 hover:text-forest-900"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Destinos sugeridos"
          className="paper-light absolute inset-x-0 top-[calc(100%+0.4rem)] z-30 max-h-72 overflow-y-auto rounded-field border border-cream-500 p-1.5 shadow-[var(--shadow-float)] scrollbar-thin"
        >
          {results.isPending ? (
            <li className="flex items-center gap-2 px-3 py-3 text-ink-muted">
              <Spinner />
              Buscando destinos…
            </li>
          ) : results.isError ? (
            <li className="px-3 py-3 text-danger-700">Não foi possível buscar destinos agora.</li>
          ) : options.length === 0 ? (
            <li className="flex items-center gap-2 px-3 py-3 text-ink-muted">
              <Search aria-hidden="true" className="size-4" />
              Nenhum destino com esse nome.
            </li>
          ) : (
            options.map((option, index) => (
              <li
                key={option.slug}
                id={`${listId}-${option.slug}`}
                role="option"
                aria-selected={option.slug === value}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option.slug)}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-sm px-2.5 py-2",
                  index === active ? "bg-orange-100" : "hover:bg-cream-200",
                )}
              >
                {option.coverImage ? (
                  <img src={option.coverImage} alt="" className="size-10 shrink-0 rounded-xs object-cover" />
                ) : (
                  <span className="size-10 shrink-0 rounded-xs bg-cream-300" />
                )}
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-medium text-forest-900">{option.name}</span>
                  <span className="truncate text-[0.88rem] text-ink-muted">{option.region.name}</span>
                </span>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
