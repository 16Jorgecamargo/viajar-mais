"use client";

import { Popover as PopoverPrimitive } from "radix-ui";
import { forwardRef, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;
export const PopoverClose = PopoverPrimitive.Close;

export const popoverSurface =
  "paper-light z-50 rounded-field border border-cream-500 text-ink shadow-[var(--shadow-float)] outline-none origin-[var(--radix-popper-transform-origin)] data-[state=closed]:[animation:menu-out_140ms_ease-in] data-[state=open]:[animation:menu-in_180ms_var(--ease-paper)]";

export const PopoverContent = forwardRef<ComponentRef<typeof PopoverPrimitive.Content>, ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>>(
  function PopoverContent({ className, align = "start", sideOffset = 8, ...props }, ref) {
    return (
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content ref={ref} align={align} sideOffset={sideOffset} className={cn(popoverSurface, "w-72 p-4", className)} {...props} />
      </PopoverPrimitive.Portal>
    );
  },
);
