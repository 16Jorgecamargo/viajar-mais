"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

export function UnreadBadge({ count, className }: { count: number; className?: string }) {
  const reduceMotion = useReducedMotion();
  const text = count > 99 ? "99+" : String(count);
  return (
    <AnimatePresence initial={false}>
      {count > 0 ? (
        <motion.span
          key="badge"
          aria-hidden="true"
          initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className={cn(
            "relief-clay pointer-events-none inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-cream-50 px-1 text-[0.72rem] font-semibold leading-none text-white shadow-[0_1px_3px_rgb(96_40_6/0.45)]",
            className,
          )}
        >
          {text}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}
