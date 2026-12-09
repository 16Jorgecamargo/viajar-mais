import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PaginationProps {
  page: number;
  totalPages: number;
  hrefFor?: (page: number) => string;
  onPageChange?: (page: number) => void;
  className?: string;
  label?: string;
}

type PageToken = number | "gap-start" | "gap-end";

export function pageTokens(page: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const tokens: PageToken[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) tokens.push("gap-start");
  for (let value = start; value <= end; value += 1) tokens.push(value);
  if (end < totalPages - 1) tokens.push("gap-end");
  tokens.push(totalPages);
  return tokens;
}

const itemClass =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-pill px-3 text-base font-medium text-forest-900 transition-colors hover:bg-forest-900/8";

function PageControl({
  target,
  disabled,
  current,
  hrefFor,
  onPageChange,
  label,
  children,
  className,
}: {
  target: number;
  disabled?: boolean;
  current?: boolean;
  hrefFor?: (page: number) => string;
  onPageChange?: (page: number) => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const classes = cn(
    itemClass,
    current && "relief-forest text-cream-200 shadow-[0_2px_4px_rgb(6_40_31/0.3)] hover:bg-forest-900",
    disabled && "pointer-events-none opacity-40",
    className,
  );
  if (disabled) {
    return (
      <span aria-disabled="true" aria-label={label} className={classes}>
        {children}
      </span>
    );
  }
  if (hrefFor) {
    return (
      <Link href={hrefFor(target)} scroll={false} aria-label={label} aria-current={current ? "page" : undefined} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => onPageChange?.(target)} aria-label={label} aria-current={current ? "page" : undefined} className={classes}>
      {children}
    </button>
  );
}

export function Pagination({ page, totalPages, hrefFor, onPageChange, className, label = "Paginação" }: PaginationProps) {
  if (totalPages <= 1) return null;
  const tokens = pageTokens(page, totalPages);
  return (
    <nav aria-label={label} className={cn("flex items-center justify-center", className)}>
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          <PageControl target={page - 1} disabled={page <= 1} hrefFor={hrefFor} onPageChange={onPageChange} label="Página anterior" className="pr-4">
            <ChevronLeft aria-hidden="true" className="size-4" />
            <span className="max-sm:sr-only">Anterior</span>
          </PageControl>
        </li>
        {tokens.map((token) =>
          typeof token === "number" ? (
            <li key={token}>
              <PageControl target={token} current={token === page} hrefFor={hrefFor} onPageChange={onPageChange} label={`Página ${token}`}>
                {token}
              </PageControl>
            </li>
          ) : (
            <li key={token} aria-hidden="true" className="px-1 text-ink-muted">
              …
            </li>
          ),
        )}
        <li>
          <PageControl target={page + 1} disabled={page >= totalPages} hrefFor={hrefFor} onPageChange={onPageChange} label="Próxima página" className="pl-4">
            <span className="max-sm:sr-only">Próxima</span>
            <ChevronRight aria-hidden="true" className="size-4" />
          </PageControl>
        </li>
      </ul>
    </nav>
  );
}
