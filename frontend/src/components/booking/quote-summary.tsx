"use client";

import type { CancellationPolicy, QuoteResponse } from "@viajar/contracts";
import { ShieldCheck, Ticket, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cancellationPolicyMeta } from "@/features/reservations/format";
import { cn } from "@/lib/cn";
import { formatCents } from "@/lib/format";

interface QuoteSummaryProps {
  quote: QuoteResponse | undefined;
  loading: boolean;
  stale: boolean;
  policy: CancellationPolicy;
  className?: string;
}

export function QuoteSummary({ quote, loading, stale, policy, className }: QuoteSummaryProps) {
  if (!quote && loading) {
    return (
      <div className={cn("flex flex-col gap-2", className)} aria-busy="true" aria-label="Calculando valores">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="mt-2 h-7 w-1/2" />
      </div>
    );
  }
  if (!quote) return null;
  const policyMeta = cancellationPolicyMeta[quote.cancellationPolicy ?? policy];
  return (
    <div className={cn("flex flex-col gap-3 transition-opacity", stale && "opacity-60", className)} aria-live="polite" aria-busy={loading || undefined}>
      <ul className="flex flex-col gap-1.5 text-[0.98rem]">
        {quote.lines.map((line, index) => (
          <li key={`${line.label}-${index}`} className="flex items-baseline justify-between gap-3">
            <span className="text-ink-soft">
              {line.label}
              {quote.kind === "experience" && line.quantity > 1 ? (
                <span className="text-ink-muted">
                  {" "}
                  · {line.quantity} × {formatCents(line.unitPriceCents)}
                </span>
              ) : null}
            </span>
            <span className="shrink-0 tabular-nums text-ink">{formatCents(line.totalCents)}</span>
          </li>
        ))}
        {quote.discountCents > 0 ? (
          <li className="flex items-baseline justify-between gap-3 font-semibold text-moss-700">
            <span>Desconto {quote.couponApplied ? `(${quote.couponApplied})` : ""}</span>
            <span className="shrink-0 tabular-nums">− {formatCents(quote.discountCents)}</span>
          </li>
        ) : null}
      </ul>
      <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-cream-500 pt-3">
        <span className="font-serif text-lg font-bold text-forest-900">Total</span>
        <span className="font-serif text-[1.6rem] font-bold leading-none tabular-nums text-forest-900">{formatCents(quote.totalCents)}</span>
      </div>
      <p className="flex items-start gap-2 text-[0.9rem] text-ink-muted">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-moss-700" />
        <span>
          <strong className="font-semibold text-ink-soft">Política {policyMeta.label.toLowerCase()}.</strong> {policyMeta.description}
        </span>
      </p>
    </div>
  );
}

interface CouponFieldProps {
  id: string;
  value: string;
  applied: string | null | undefined;
  error: string | null | undefined;
  onApply: (code: string) => void;
}

export function CouponField({ id, value, applied, error, onApply }: CouponFieldProps) {
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(Boolean(value));
  const errorId = `${id}-error`;

  function submit(event: FormEvent) {
    event.preventDefault();
    onApply(draft.trim().toUpperCase());
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 self-start rounded-xs text-[0.95rem] font-semibold text-petrol-700 underline decoration-petrol-700/40 decoration-2 underline-offset-4 hover:decoration-petrol-700">
        <Ticket aria-hidden="true" className="size-4" />
        Tenho um cupom
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.95rem] font-semibold text-forest-900">
        Cupom de desconto
      </label>
      <div className="flex gap-2" role="group">
        <Input
          id={id}
          value={draft}
          onChange={(event) => setDraft(event.target.value.toUpperCase())}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit(event);
          }}
          placeholder="EX.: PINHAO10"
          maxLength={40}
          autoComplete="off"
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-11 uppercase"
        />
        {applied && applied === value ? (
          <Button
            variant="ghost"
            size="md"
            onClick={() => {
              setDraft("");
              onApply("");
            }}
          >
            <X aria-hidden="true" />
            Remover
          </Button>
        ) : (
          <Button variant="paper" size="md" onClick={submit} disabled={!draft.trim()}>
            Aplicar
          </Button>
        )}
      </div>
      {error && value ? (
        <p id={errorId} className="text-[0.9rem] font-medium text-danger-600">
          {error}
        </p>
      ) : applied ? (
        <p className="text-[0.9rem] font-medium text-moss-700">Cupom {applied} aplicado.</p>
      ) : null}
    </div>
  );
}
