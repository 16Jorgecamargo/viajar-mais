"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ItineraryDay, ItineraryItem } from "@viajar/contracts";
import { ArrowDown, ArrowUp, BedDouble, CalendarArrowDown, Clock, GripVertical, Link2, MoreVertical, Pencil, StickyNote, Tent, Ticket, Trash2 } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { badgeVariants, reservationStatusMeta } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/cn";
import { formatCents } from "@/lib/format";
import { dayLabel, timeRangeLabel } from "./itinerary-format";

export interface ItemActions {
  onEdit: (item: ItineraryItem) => void;
  onDelete: (item: ItineraryItem) => void;
  onMoveToDay: (item: ItineraryItem, dayId: string) => void;
  onShift: (item: ItineraryItem, direction: -1 | 1) => void;
}

interface ItemCardProps extends ItemActions {
  item: ItineraryItem;
  days: ItineraryDay[];
  index: number;
  count: number;
  disabled?: boolean;
}

function targetHref(item: ItineraryItem): string | null {
  if (!item.target) return null;
  return item.target.target === "accommodation" ? `/hospedagens/${item.target.slug}` : `/experiencias/${item.target.slug}`;
}

export function ItemCardBody({ item, dragging }: { item: ItineraryItem; dragging?: boolean }) {
  const time = timeRangeLabel(item.startTime, item.endTime);
  if (item.kind === "note") {
    return (
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-orange-100 text-warning-800">
          <StickyNote className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[0.8rem] font-semibold uppercase tracking-wide text-ink-muted">Anotação</span>
          <p className={cn("whitespace-pre-line break-words text-[0.98rem] text-ink", dragging && "line-clamp-2")}>{item.note}</p>
          {time ? (
            <span className="flex items-center gap-1 text-[0.88rem] text-ink-muted">
              <Clock aria-hidden="true" className="size-3.5" />
              {time}
            </span>
          ) : null}
        </div>
      </div>
    );
  }
  const href = targetHref(item);
  const KindIcon = item.kind === "accommodation" ? BedDouble : Tent;
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      {item.target?.coverImage ? (
        <img src={item.target.coverImage} alt="" aria-hidden="true" className="size-16 shrink-0 rounded-sm border border-cream-500 object-cover sm:size-[4.5rem]" />
      ) : (
        <span aria-hidden="true" className="inline-flex size-16 shrink-0 items-center justify-center rounded-sm bg-cream-300 text-forest-900 sm:size-[4.5rem]">
          <KindIcon className="size-6" />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-[0.8rem] font-semibold uppercase tracking-wide text-ink-muted">
          <KindIcon aria-hidden="true" className="size-3.5" />
          {item.kind === "accommodation" ? "Hospedagem" : "Experiência"}
        </span>
        {item.target ? (
          href && !dragging ? (
            <Link href={href} className="line-clamp-2 break-words font-serif text-[1.08rem] font-bold leading-snug text-forest-900 hover:underline hover:decoration-2 hover:underline-offset-4">
              {item.target.name}
            </Link>
          ) : (
            <span className="line-clamp-2 break-words font-serif text-[1.08rem] font-bold leading-snug text-forest-900">{item.target.name}</span>
          )
        ) : (
          <span className="font-semibold text-ink-muted">Serviço indisponível</span>
        )}
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.88rem] text-ink-muted">
          {item.target ? <span>{item.target.destination.name}</span> : null}
          {time ? (
            <span className="flex items-center gap-1">
              <Clock aria-hidden="true" className="size-3.5" />
              {time}
            </span>
          ) : null}
          {!item.reservation && item.target?.fromPriceCents ? <span>a partir de {formatCents(item.target.fromPriceCents)}</span> : null}
        </span>
        {item.note ? <p className="line-clamp-2 text-[0.92rem] text-ink-soft">{item.note}</p> : null}
        {item.reservation ? (
          <Link
            href={`/conta/reservas/${item.reservation.code}`}
            className={cn(badgeVariants({ tone: reservationStatusMeta[item.reservation.status].tone }), "mt-1 self-start hover:underline hover:underline-offset-2")}
          >
            <Ticket aria-hidden="true" className="size-3.5" />
            {item.reservation.code} · {reservationStatusMeta[item.reservation.status].label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function SortableItemCard({ item, days, index, count, disabled, onEdit, onDelete, onMoveToDay, onShift }: ItemCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled });
  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition };
  const notePreview = item.note ? item.note.trim().slice(0, 60) : "";
  const name = item.kind === "note" ? (notePreview ? `anotação “${notePreview}”` : "anotação") : (item.target?.name ?? "atividade");
  const otherDays = days.filter((day) => day.id !== item.dayId);
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-start gap-1.5 rounded-field border py-3 pl-1.5 pr-2 shadow-[var(--shadow-paper)] transition-shadow sm:gap-2",
        item.kind === "note" ? "border-dashed border-orange-300 bg-cream-200/60" : "border-cream-500 bg-cream-50",
        isDragging && "relative z-10 opacity-40",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Arrastar ${name}`}
        disabled={disabled}
        className="inline-flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-cream-300 hover:text-forest-900 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
      >
        <GripVertical aria-hidden="true" className="size-5" />
      </button>
      <ItemCardBody item={item} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`Ações de ${name}`} className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-forest-900/8 hover:text-forest-900">
            <MoreVertical aria-hidden="true" className="size-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-[70dvh] overflow-y-auto">
          <DropdownMenuItem onSelect={() => onEdit(item)}>
            {item.kind === "note" ? <Pencil aria-hidden="true" /> : <Link2 aria-hidden="true" />}
            {item.kind === "note" ? "Editar anotação" : "Editar horário e reserva"}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={index === 0 || disabled} onSelect={() => onShift(item, -1)}>
            <ArrowUp aria-hidden="true" />
            Subir
          </DropdownMenuItem>
          <DropdownMenuItem disabled={index === count - 1 || disabled} onSelect={() => onShift(item, 1)}>
            <ArrowDown aria-hidden="true" />
            Descer
          </DropdownMenuItem>
          {otherDays.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Mover para</DropdownMenuLabel>
              {otherDays.map((day) => (
                <DropdownMenuItem key={day.id} disabled={disabled} onSelect={() => onMoveToDay(item, day.id)}>
                  <CalendarArrowDown aria-hidden="true" />
                  {day.title ? `Dia ${day.dayNumber} · ${day.title}` : dayLabel(day.dayNumber, day.date)}
                </DropdownMenuItem>
              ))}
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem tone="danger" onSelect={() => onDelete(item)}>
            <Trash2 aria-hidden="true" />
            Remover do roteiro
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
