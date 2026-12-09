"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Itinerary, ItineraryDay, ItineraryItem } from "@viajar/contracts";
import { Check, Pencil, Plus, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useReorderItineraryMutation, useUpdateItineraryDayMutation } from "@/features/itineraries/hooks";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { ItemCardBody, SortableItemCard, type ItemActions } from "./itinerary-item-card";

type Columns = Record<string, string[]>;

const dayPrefix = "day:";

function columnsOf(itinerary: Itinerary): Columns {
  return Object.fromEntries(itinerary.days.map((day) => [day.id, [...day.items].sort((a, b) => a.position - b.position).map((item) => item.id)]));
}

function findColumn(columns: Columns, id: string): string | null {
  if (id.startsWith(dayPrefix)) return id.slice(dayPrefix.length);
  return Object.keys(columns).find((dayId) => columns[dayId]?.includes(id)) ?? null;
}

function applyColumns(itinerary: Itinerary, columns: Columns): Itinerary {
  const byId = new Map(itinerary.days.flatMap((day) => day.items).map((item) => [item.id, item]));
  return {
    ...itinerary,
    days: itinerary.days.map((day) => ({
      ...day,
      items: (columns[day.id] ?? []).flatMap((itemId, position) => {
        const item = byId.get(itemId);
        return item ? [{ ...item, dayId: day.id, position }] : [];
      }),
    })),
  };
}

function movesBetween(previous: Itinerary, next: Itinerary) {
  const before = new Map(previous.days.flatMap((day) => day.items).map((item) => [item.id, item]));
  const touchedDays = new Set<string>();
  for (const day of next.days) {
    for (const item of day.items) {
      const old = before.get(item.id);
      if (!old || old.dayId !== item.dayId || old.position !== item.position) {
        touchedDays.add(item.dayId);
        if (old) touchedDays.add(old.dayId);
      }
    }
  }
  return next.days
    .filter((day) => touchedDays.has(day.id))
    .flatMap((day) => day.items.map((item) => ({ id: item.id, dayId: day.id, position: item.position })));
}

interface DayTitleEditorProps {
  itineraryId: string;
  day: ItineraryDay;
}

function DayTitleEditor({ itineraryId, day }: DayTitleEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(day.title ?? "");
  const mutation = useUpdateItineraryDayMutation(itineraryId);
  const dateLabel = day.date ? formatDate(day.date, "EEEE, d 'de' MMMM") : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    const title = draft.trim();
    mutation.mutate({ dayId: day.id, input: { title: title || null } }, { onSuccess: () => setEditing(false) });
  }

  if (editing) {
    return (
      <form onSubmit={submit} className="flex min-w-0 flex-1 items-center gap-1.5">
        <Input
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setEditing(false);
          }}
          maxLength={120}
          placeholder="Ex.: Chegada e pôr do sol"
          aria-label={`Título do dia ${day.dayNumber}`}
          className="h-10"
        />
        <IconButton type="submit" label="Salvar título" loading={mutation.isPending}>
          <Check aria-hidden="true" />
        </IconButton>
        <IconButton type="button" label="Cancelar edição" onClick={() => setEditing(false)}>
          <X aria-hidden="true" />
        </IconButton>
      </form>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div className="flex min-w-0 flex-col">
        <h3 className="line-clamp-2 break-words font-serif text-[1.25rem] first-letter:uppercase font-bold leading-tight text-forest-900">{day.title || dateLabel || `Dia ${day.dayNumber}`}</h3>
        {day.title && dateLabel ? <span className="text-[0.9rem] text-ink-muted first-letter:uppercase">{dateLabel}</span> : null}
      </div>
      <IconButton
        label={day.title ? `Renomear dia ${day.dayNumber}` : `Dar um título ao dia ${day.dayNumber}`}
        onClick={() => {
          setDraft(day.title ?? "");
          setEditing(true);
        }}
        className="shrink-0"
      >
        <Pencil aria-hidden="true" />
      </IconButton>
    </div>
  );
}

interface DayColumnProps extends ItemActions {
  itinerary: Itinerary;
  day: ItineraryDay;
  itemIds: string[];
  itemsById: Map<string, ItineraryItem>;
  busy: boolean;
  onAdd: (day: ItineraryDay) => void;
}

function DayColumn({ itinerary, day, itemIds, itemsById, busy, onAdd, ...actions }: DayColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `${dayPrefix}${day.id}` });
  return (
    <section aria-labelledby={`day-${day.id}-badge`} className="paper-light flex flex-col gap-3 rounded-sheet border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:p-5">
      <header className="flex items-center gap-3">
        <span
          id={`day-${day.id}-badge`}
          className="relief-forest inline-flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-[0.9rem_0.9rem_0.9rem_0.3rem] px-2 text-cream-200"
        >
          <span className="text-[0.68rem] font-semibold uppercase leading-none tracking-wider">Dia</span>
          <span className="font-serif text-xl font-bold leading-none">{day.dayNumber}</span>
        </span>
        <DayTitleEditor itineraryId={itinerary.id} day={day} />
      </header>
      <SortableContext id={day.id} items={itemIds} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={cn(
            "flex min-h-16 flex-col gap-2.5 rounded-field transition-colors",
            itemIds.length === 0 && "items-center justify-center border-2 border-dashed border-cream-500 px-4 py-5 text-center",
            isOver && "bg-moss-100/60 outline-2 outline-dashed outline-moss-600/60",
          )}
        >
          {itemIds.length === 0 ? (
            <li className="text-[0.95rem] text-ink-muted">Dia livre. Arraste uma atividade para cá ou adicione uma nova.</li>
          ) : (
            itemIds.map((itemId, index) => {
              const item = itemsById.get(itemId);
              return item ? <SortableItemCard key={itemId} item={item} days={itinerary.days} index={index} count={itemIds.length} disabled={busy} {...actions} /> : null;
            })
          )}
        </ul>
      </SortableContext>
      <Button variant="ghost" size="sm" className="self-start text-terracotta-700" onClick={() => onAdd(day)}>
        <Plus aria-hidden="true" />
        Adicionar atividade
      </Button>
    </section>
  );
}

interface ItineraryBoardProps {
  itinerary: Itinerary;
  onAdd: (day: ItineraryDay) => void;
  onEdit: (item: ItineraryItem) => void;
  onDelete: (item: ItineraryItem) => void;
}

export function ItineraryBoard({ itinerary, onAdd, onEdit, onDelete }: ItineraryBoardProps) {
  const reorder = useReorderItineraryMutation(itinerary.id);
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const baseColumns = useMemo(() => columnsOf(itinerary), [itinerary]);
  const columns = dragColumns ?? baseColumns;
  const itemsById = useMemo(() => new Map(itinerary.days.flatMap((day) => day.items).map((item) => [item.id, item])), [itinerary]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function commit(nextColumns: Columns, message: string) {
    const optimistic = applyColumns(itinerary, nextColumns);
    const items = movesBetween(itinerary, optimistic);
    setDragColumns(null);
    if (items.length === 0) return;
    setAnnouncement(message);
    reorder.mutate({ input: { items }, optimistic, previous: itinerary });
  }

  function dayName(dayId: string) {
    const day = itinerary.days.find((entry) => entry.id === dayId);
    return day ? `dia ${day.dayNumber}` : "outro dia";
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
    setDragColumns(baseColumns);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    setDragColumns((current) => {
      const state = current ?? baseColumns;
      const from = findColumn(state, String(active.id));
      const to = findColumn(state, String(over.id));
      if (!from || !to || from === to) return state;
      const fromItems = (state[from] ?? []).filter((id) => id !== active.id);
      const toItems = [...(state[to] ?? [])];
      const overIndex = toItems.indexOf(String(over.id));
      toItems.splice(overIndex >= 0 ? overIndex : toItems.length, 0, String(active.id));
      return { ...state, [from]: fromItems, [to]: toItems };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    const state = dragColumns ?? baseColumns;
    if (!over) {
      setDragColumns(null);
      return;
    }
    const column = findColumn(state, String(active.id));
    if (!column) {
      setDragColumns(null);
      return;
    }
    const list = state[column] ?? [];
    const oldIndex = list.indexOf(String(active.id));
    const overIndex = list.indexOf(String(over.id));
    const next = overIndex >= 0 && overIndex !== oldIndex ? { ...state, [column]: arrayMove(list, oldIndex, overIndex) } : state;
    commit(next, `Atividade movida para o ${dayName(column)}.`);
  }

  const actions: ItemActions = {
    onEdit,
    onDelete,
    onMoveToDay: (item, dayId) => {
      const next: Columns = { ...baseColumns, [item.dayId]: (baseColumns[item.dayId] ?? []).filter((id) => id !== item.id), [dayId]: [...(baseColumns[dayId] ?? []), item.id] };
      commit(next, `Atividade movida para o ${dayName(dayId)}.`);
    },
    onShift: (item, direction) => {
      const list = baseColumns[item.dayId] ?? [];
      const index = list.indexOf(item.id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= list.length) return;
      commit({ ...baseColumns, [item.dayId]: arrayMove(list, index, target) }, direction < 0 ? "Atividade movida para cima." : "Atividade movida para baixo.");
    },
  };

  const activeItem = activeId ? itemsById.get(activeId) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveId(null);
        setDragColumns(null);
      }}
      accessibility={{
        screenReaderInstructions: { draggable: "Para mover, pressione espaço ou enter, use as setas e confirme com espaço. Esc cancela." },
        announcements: {
          onDragStart: () => "Atividade selecionada para mover.",
          onDragOver: ({ over }) => (over ? "Atividade sobre uma nova posição." : "Atividade fora de uma lista."),
          onDragEnd: ({ over }) => (over ? "Atividade solta na nova posição." : "Movimento cancelado."),
          onDragCancel: () => "Movimento cancelado.",
        },
      }}
    >
      <div className="flex flex-col gap-4">
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
        {itinerary.days.map((day) => (
          <DayColumn
            key={day.id}
            itinerary={itinerary}
            day={day}
            itemIds={columns[day.id] ?? []}
            itemsById={itemsById}
            busy={reorder.isPending}
            onAdd={onAdd}
            {...actions}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
        {activeItem ? (
          <div className="flex rotate-[-1.5deg] cursor-grabbing items-start gap-2 rounded-field border border-terracotta-600 bg-cream-50 px-3 py-3 shadow-[var(--shadow-lift)]">
            <ItemCardBody item={activeItem} dragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
