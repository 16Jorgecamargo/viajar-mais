"use client";

import { CalendarDays, X } from "lucide-react";
import { useState } from "react";
import type { DateRange, Matcher } from "react-day-picker";
import { cn } from "@/lib/cn";
import { formatDate, formatShortDate } from "@/lib/format";
import { useMediaQuery } from "@/lib/use-media-query";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { fieldBase } from "./field-styles";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

interface TriggerProps {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  disabled?: boolean;
  className?: string;
}

interface DatePickerProps extends TriggerProps {
  value: Date | undefined;
  onChange: (value: Date | undefined) => void;
  placeholder?: string;
  disabledDays?: Matcher | Matcher[];
  fromDate?: Date;
}

export function DatePicker({ value, onChange, placeholder = "Escolha uma data", disabledDays, fromDate, className, disabled, ...aria }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" disabled={disabled} className={cn(fieldBase, "flex h-12 items-center gap-3 text-left", !value && "text-ink-muted/80", className)} {...aria}>
          <CalendarDays aria-hidden="true" className="size-[1.1rem] shrink-0 text-ink-muted" />
          <span className="truncate">{value ? formatDate(value, "EEE, d 'de' MMMM 'de' yyyy") : placeholder}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(next) => {
            onChange(next);
            if (next) setOpen(false);
          }}
          disabled={disabledDays}
          startMonth={fromDate}
          defaultMonth={value ?? fromDate}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

interface DateRangePickerProps extends TriggerProps {
  value: DateRange | undefined;
  onChange: (value: DateRange | undefined) => void;
  placeholder?: string;
  disabledDays?: Matcher | Matcher[];
  fromDate?: Date;
  minNights?: number;
}

function nightsBetween(range: DateRange | undefined): number {
  if (!range?.from || !range.to) return 0;
  return Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000);
}

export function DateRangePicker({
  value,
  onChange,
  placeholder = "Entrada e saída",
  disabledDays,
  fromDate,
  minNights = 1,
  className,
  disabled,
  ...aria
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const wide = useMediaQuery("(min-width: 640px)");
  const nights = nightsBetween(value);
  const label =
    value?.from && value.to
      ? `${formatShortDate(value.from)} – ${formatShortDate(value.to)}`
      : value?.from
        ? `${formatShortDate(value.from)} – escolha a saída`
        : placeholder;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(fieldBase, "flex h-12 items-center gap-3 text-left", !value?.from && "text-ink-muted/80", className)}
          {...aria}
        >
          <CalendarDays aria-hidden="true" className="size-[1.1rem] shrink-0 text-ink-muted" />
          <span className="truncate">{label}</span>
          {nights > 0 ? (
            <span className="ml-auto shrink-0 rounded-xs bg-orange-100 px-2 py-0.5 text-[0.85rem] font-semibold text-warning-800">
              {nights} {nights === 1 ? "noite" : "noites"}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto max-w-[calc(100vw-1.5rem)] p-3">
        <Calendar
          mode="range"
          selected={value}
          onSelect={onChange}
          numberOfMonths={wide ? 2 : 1}
          disabled={disabledDays}
          startMonth={fromDate}
          defaultMonth={value?.from ?? fromDate}
          min={minNights}
          autoFocus
        />
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-dashed border-cream-500 pt-3">
          <Button variant="ghost" size="sm" onClick={() => onChange(undefined)} disabled={!value?.from}>
            <X aria-hidden="true" />
            Limpar datas
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={!value?.from || !value.to}>
            Aplicar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
