"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

interface CountStepperProps {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  className?: string;
}

export function CountStepper({ id, label, hint, value, min, max, onChange, className }: CountStepperProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <div className="flex min-w-0 flex-col">
        <span id={`${id}-label`} className="text-[0.98rem] font-semibold text-forest-900">
          {label}
        </span>
        {hint ? (
          <span id={hintId} className="text-[0.88rem] text-ink-muted">
            {hint}
          </span>
        ) : null}
      </div>
      <div role="group" aria-labelledby={`${id}-label`} aria-describedby={hintId} className="flex shrink-0 items-center gap-1 rounded-pill border border-cream-500 bg-cream-50 p-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="inline-flex size-9 items-center justify-center rounded-full text-forest-900 transition-colors hover:bg-cream-300 disabled:opacity-35"
          aria-label={`Diminuir ${label.toLowerCase()}`}
        >
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <output id={id} aria-live="polite" className="w-8 text-center text-[1.05rem] font-semibold tabular-nums text-forest-900">
          {value}
        </output>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="inline-flex size-9 items-center justify-center rounded-full text-forest-900 transition-colors hover:bg-cream-300 disabled:opacity-35"
          aria-label={`Aumentar ${label.toLowerCase()}`}
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
