"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const TooltipProvider = TooltipPrimitive.Provider;

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
}

export function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  return (
    <TooltipPrimitive.Root delayDuration={250}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={8}
          className={cn(
            "relief-forest z-50 max-w-64 rounded-sm px-3 py-1.5 text-[0.92rem] font-medium text-cream-200 shadow-[var(--shadow-float)] data-[state=closed]:[animation:overlay-out_100ms_ease-in] data-[state=delayed-open]:[animation:menu-in_160ms_var(--ease-paper)]",
            className,
          )}
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-forest-900" width={12} height={6} />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
