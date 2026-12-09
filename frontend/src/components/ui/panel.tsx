import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PanelProps {
  id: string;
  title: string;
  description?: ReactNode;
  action?: { href: string; label: string };
  aside?: ReactNode;
  tone?: "paper" | "danger";
  className?: string;
  children: ReactNode;
}

export function Panel({ id, title, description, action, aside, tone = "paper", className, children }: PanelProps) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "flex scroll-mt-24 flex-col gap-4 rounded-sheet border p-5 shadow-[var(--shadow-paper)] sm:p-6",
        tone === "danger" ? "border-danger-600/30 bg-cream-50" : "paper-light border-cream-500/80",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className={cn("font-serif text-[1.4rem] font-bold leading-tight", tone === "danger" ? "text-danger-700" : "text-forest-900")}>
            {title}
          </h2>
          {description ? <p className="text-[0.98rem] text-ink-muted">{description}</p> : null}
        </div>
        {action ? (
          <Link
            href={action.href}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill px-3 text-[0.95rem] font-semibold text-terracotta-700 transition-colors hover:bg-terracotta-100/60"
          >
            {action.label}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : null}
        {aside}
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}
