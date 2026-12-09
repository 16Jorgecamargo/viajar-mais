"use client";

import { ptBR } from "react-day-picker/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { cn } from "@/lib/cn";

export type CalendarProps = DayPickerProps;

export function Calendar({ className, classNames, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={ptBR}
      showOutsideDays
      className={cn("relative p-1", className)}
      classNames={{
        root: "relative",
        months: "flex flex-col gap-6 sm:flex-row",
        month: "flex flex-col gap-3",
        month_caption: "flex h-10 items-center justify-center",
        caption_label: "font-serif text-lg font-bold capitalize text-forest-900",
        nav: "absolute inset-x-0 top-0 z-10 flex h-10 items-center justify-between",
        button_previous:
          "inline-flex size-10 items-center justify-center rounded-full text-forest-900 transition-colors hover:bg-forest-900/8 disabled:opacity-30",
        button_next:
          "inline-flex size-10 items-center justify-center rounded-full text-forest-900 transition-colors hover:bg-forest-900/8 disabled:opacity-30",
        month_grid: "border-collapse",
        weekdays: "",
        weekday: "h-8 w-10 pb-1 text-center text-[0.8rem] font-semibold capitalize text-ink-muted",
        week: "",
        day: "relative size-10 p-0 text-center align-middle",
        day_button:
          "relative z-10 inline-flex size-10 items-center justify-center rounded-full text-[0.98rem] text-ink transition-colors hover:bg-cream-300 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-petrol-700",
        today: "[&>button]:font-bold [&>button]:text-terracotta-700 [&>button]:underline [&>button]:decoration-2 [&>button]:underline-offset-4",
        selected: "[&>button]:relief-clay [&>button]:text-white [&>button]:hover:bg-terracotta-700 [&>button]:no-underline",
        range_start: "bg-[linear-gradient(90deg,transparent_50%,#f6c896_50%)]",
        range_end: "bg-[linear-gradient(90deg,#f6c896_50%,transparent_50%)]",
        range_middle: "bg-[#f6c896] [&>button]:!bg-none [&>button]:!bg-transparent [&>button]:!text-forest-900 [&>button]:hover:!bg-orange-300/40",
        outside: "[&>button]:text-ink-muted/50",
        disabled: "[&>button]:pointer-events-none [&>button]:text-ink-muted/40 [&>button]:line-through",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? <ChevronLeft aria-hidden="true" className="size-5" /> : <ChevronRight aria-hidden="true" className="size-5" />,
      }}
      {...props}
    />
  );
}
