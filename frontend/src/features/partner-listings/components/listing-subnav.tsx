"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { layoutSpring } from "@/lib/motion";

export interface SubnavItem {
  id: string;
  label: string;
  href: string;
  count?: number;
}

export function ListingSubnav({ items, active, label }: { items: SubnavItem[]; active: string; label: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <nav aria-label={label} className="max-w-full overflow-x-auto scrollbar-thin">
      <ul className="inline-flex items-center gap-1 rounded-pill border border-cream-500 bg-cream-300/70 p-1 shadow-[var(--shadow-inset-field)]">
        {items.map((item) => {
          const current = item.id === active;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                replace
                scroll={false}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-pill px-3 sm:gap-2 sm:px-4 text-[0.98rem] font-medium transition-colors",
                  current ? "text-white" : "text-ink-soft hover:text-forest-900",
                )}
              >
                {current ? (
                  <motion.span
                    layoutId={`${label}-subnav`}
                    transition={reduceMotion ? { duration: 0 } : layoutSpring}
                    aria-hidden="true"
                    className="relief-moss absolute inset-0 rounded-pill shadow-[var(--shadow-bevel-moss),0_2px_4px_rgb(30_50_6/0.3)]"
                  />
                ) : null}
                <span className="relative">{item.label}</span>
                {item.count !== undefined ? (
                  <span className={cn("relative rounded-pill px-1.5 text-[0.82rem] font-semibold tabular-nums", current ? "bg-white/20" : "bg-cream-500/60")}>{item.count}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
