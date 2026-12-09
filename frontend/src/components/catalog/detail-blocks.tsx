import type { CancellationPolicy } from "@viajar/contracts";
import { ChevronRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { cancellationPolicyText } from "./listing-format";

export interface Crumb {
  href?: string;
  label: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Você está em" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-[0.95rem] text-ink-muted">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1">
            {index > 0 ? <ChevronRight aria-hidden="true" className="size-4 opacity-60" /> : null}
            {item.href ? (
              <Link href={item.href} className="rounded-xs underline-offset-4 hover:text-forest-900 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-forest-900">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function DetailSection({ id, title, children, className, aside }: { id?: string; title: string; children: ReactNode; className?: string; aside?: ReactNode }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={cn("flex scroll-mt-28 flex-col gap-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={headingId} className="font-display text-[clamp(1.5rem,2.4vw,1.95rem)] leading-tight text-forest-900">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Paragraphs({ text, className }: { text: string; className?: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <div className={cn("flex flex-col gap-3 text-[1.05rem] leading-relaxed text-ink-soft", className)}>
      {blocks.map((block, index) => (
        <p key={index} className="whitespace-pre-line">
          {block}
        </p>
      ))}
    </div>
  );
}

export function CancellationPolicyCard({ policy }: { policy: CancellationPolicy }) {
  const text = cancellationPolicyText[policy];
  return (
    <div className="paper-light flex flex-col gap-3 rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
      <div className="flex items-center gap-3">
        <span className="relief-petrol grid size-10 shrink-0 place-items-center rounded-full text-white">
          <ShieldCheck aria-hidden="true" className="size-5" />
        </span>
        <div className="leading-tight">
          <p className="text-[0.85rem] font-semibold uppercase tracking-[0.12em] text-petrol-700">Política de cancelamento</p>
          <p className="font-serif text-[1.2rem] font-bold text-forest-900">{text.name}</p>
        </div>
      </div>
      <p className="text-[1.02rem] text-ink-soft">{text.headline}</p>
      <ul className="flex flex-col gap-1.5 border-t border-dashed border-cream-500 pt-3 text-[0.98rem] text-ink-soft">
        {text.steps.map((step) => (
          <li key={step} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-terracotta-700" />
            {step}
          </li>
        ))}
      </ul>
      <p className="text-[0.88rem] text-ink-muted">A política vale como estava no momento da reserva, mesmo que o parceiro a mude depois.</p>
    </div>
  );
}

export function FactList({ items }: { items: { icon: ReactNode; label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-start gap-3 rounded-sm border border-cream-500/70 bg-cream-50/70 px-4 py-3">
          <span className="mt-0.5 text-moss-700 [&_svg]:size-5">{item.icon}</span>
          <div className="leading-snug">
            <dt className="text-[0.88rem] text-ink-muted">{item.label}</dt>
            <dd className="font-medium text-forest-900">{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
