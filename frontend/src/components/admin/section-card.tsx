import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface SectionCardProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function SectionCard({ title, description, actions, className, children }: SectionCardProps) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-card border border-cream-500/80 bg-cream-50 p-5 shadow-[var(--shadow-paper)] sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-serif text-[1.3rem] font-bold leading-tight text-forest-900">{title}</h2>
          {description ? <p className="text-[0.95rem] text-ink-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
