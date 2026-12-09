"use client";

import { Star } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

const ratingFormatter = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

interface RatingStarsProps {
  value: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
  showValue?: boolean;
}

const starSize = { sm: "size-4", md: "size-5" };

export function RatingStars({ value, count, size = "sm", className, showValue = true }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, value));
  const label = `Nota ${ratingFormatter.format(clamped)} de 5${count !== undefined ? `, ${formatNumber(count)} ${count === 1 ? "avaliação" : "avaliações"}` : ""}`;
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="relative inline-flex" aria-hidden="true">
        <span className="flex gap-0.5 text-cream-500">
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} className={cn(starSize[size], "fill-current")} strokeWidth={1.5} />
          ))}
        </span>
        <span className="absolute inset-0 flex gap-0.5 overflow-hidden text-orange-500" style={{ width: `${(clamped / 5) * 100}%` }}>
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} className={cn(starSize[size], "shrink-0 fill-current stroke-orange-600")} strokeWidth={1.5} />
          ))}
        </span>
      </span>
      {showValue ? (
        <span aria-hidden="true" className="text-[0.95rem] font-semibold text-forest-900">
          {ratingFormatter.format(clamped)}
          {count !== undefined ? <span className="ml-1 font-normal text-ink-muted">({formatNumber(count)})</span> : null}
        </span>
      ) : null}
    </span>
  );
}

const ratingWords = ["Muito ruim", "Ruim", "Regular", "Boa", "Excelente"];

interface RatingInputProps {
  value: number | null;
  onChange: (value: number) => void;
  name?: string;
  label: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

export function RatingInput({ value, onChange, name, label, disabled, invalid, describedBy }: RatingInputProps) {
  const generated = useId();
  const groupName = name ?? generated;
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  return (
    <fieldset aria-describedby={describedBy} aria-invalid={invalid || undefined} disabled={disabled} className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-[0.95rem] font-semibold text-forest-900">{label}</legend>
      <div className="flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHover(null)}>
          {Array.from({ length: 5 }, (_, index) => {
            const score = index + 1;
            const id = `${groupName}-${score}`;
            return (
              <label key={score} htmlFor={id} onMouseEnter={() => setHover(score)} className="cursor-pointer p-0.5 has-[:focus-visible]:rounded-xs has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-petrol-700">
                <input
                  id={id}
                  type="radio"
                  name={groupName}
                  value={score}
                  checked={value === score}
                  onChange={() => onChange(score)}
                  className="sr-only"
                />
                <Star
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className={cn(
                    "size-8 transition-[color,transform] duration-150",
                    score <= shown ? "fill-orange-500 stroke-orange-600 text-orange-500" : "fill-cream-300 stroke-cream-600 text-cream-300",
                    hover === score && "scale-110",
                  )}
                />
                <span className="sr-only">
                  {score} de 5, {ratingWords[index]}
                </span>
              </label>
            );
          })}
        </div>
        <span aria-hidden="true" className="min-w-[6rem] text-[0.95rem] font-medium text-ink-soft">
          {shown ? ratingWords[shown - 1] : ""}
        </span>
      </div>
    </fieldset>
  );
}
