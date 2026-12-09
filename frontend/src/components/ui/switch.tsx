"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import { forwardRef, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";

export const Switch = forwardRef<ComponentRef<typeof SwitchPrimitive.Root>, ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>>(
  function Switch({ className, ...props }, ref) {
    return (
      <SwitchPrimitive.Root
        ref={ref}
        className={cn(
          "peer relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-cream-600/70 bg-cream-300 shadow-[var(--shadow-inset-field)] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-moss-700 data-[state=checked]:bg-moss-600",
          className,
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb className="paper-light block size-5.5 translate-x-0.5 rounded-full shadow-[var(--shadow-bevel-paper),0_1px_3px_rgb(48_30_8/0.4)] transition-transform duration-200 ease-[var(--ease-paper)] data-[state=checked]:translate-x-[1.375rem]" />
      </SwitchPrimitive.Root>
    );
  },
);
