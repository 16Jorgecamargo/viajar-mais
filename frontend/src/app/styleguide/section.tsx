import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function GuideSection({ id, title, description, children, className }: { id: string; title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-28 border-t border-dashed border-cream-500 py-12 first:border-t-0", className)}>
      <div className="mb-6 flex flex-col gap-1">
        <h2 id={`${id}-title`} className="font-serif text-[1.75rem] font-bold text-forest-900">
          {title}
        </h2>
        {description ? <p className="max-w-[64ch] text-ink-soft">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function StateRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[0.85rem] font-semibold text-ink-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export const forcedFocus = "outline outline-3 outline-offset-3 outline-petrol-700";
