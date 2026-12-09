import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  detail?: ReactNode;
  href?: { href: string; label: string };
  emphasis?: boolean;
  className?: string;
}

export function StatCard({ label, value, icon: Icon, detail, href, emphasis, className }: StatCardProps) {
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-card border p-4 sm:p-5",
        emphasis ? "relief-forest border-forest-950 text-cream-200 shadow-[var(--shadow-paper)]" : "border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]",
        className,
      )}
      data-surface={emphasis ? "dark" : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-[0.95rem] font-semibold", emphasis ? "text-cream-200/85" : "text-ink-soft")}>{label}</p>
        <Icon aria-hidden="true" className={cn("size-5 shrink-0", emphasis ? "text-orange-300" : "text-moss-700")} />
      </div>
      <p className={cn("font-serif text-[1.75rem] font-bold sm:text-[2rem] leading-none tabular-nums", emphasis ? "text-cream-50" : "text-forest-900")}>{value}</p>
      {detail ? <div className={cn("text-[0.92rem]", emphasis ? "text-cream-200/80" : "text-ink-muted")}>{detail}</div> : null}
      {href ? (
        <Link href={href.href} className={cn("mt-auto text-[0.95rem] font-semibold underline decoration-2 underline-offset-4", emphasis ? "text-orange-300 decoration-orange-300/50" : "text-terracotta-700 decoration-terracotta-700/40 hover:decoration-terracotta-700")}>
          {href.label}
        </Link>
      ) : null}
    </div>
  );
}
