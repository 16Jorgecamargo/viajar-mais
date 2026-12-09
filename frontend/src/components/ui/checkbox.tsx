"use client";

import { Check, Minus } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { forwardRef, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";

export const Checkbox = forwardRef<ComponentRef<typeof CheckboxPrimitive.Root>, ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>>(
  function Checkbox({ className, ...props }, ref) {
    return (
      <CheckboxPrimitive.Root
        ref={ref}
        className={cn(
          "peer grid size-[1.375rem] shrink-0 place-items-center rounded-[0.45rem] border-[1.5px] border-cream-600 bg-cream-50 text-white shadow-[var(--shadow-inset-field)] transition-colors duration-150 hover:border-forest-700 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger-600 data-[state=checked]:border-moss-700 data-[state=checked]:bg-moss-600 data-[state=indeterminate]:border-moss-700 data-[state=indeterminate]:bg-moss-600",
          className,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className="grid place-items-center">
          {props.checked === "indeterminate" ? (
            <Minus aria-hidden="true" strokeWidth={3} className="size-3.5" />
          ) : (
            <Check aria-hidden="true" strokeWidth={3} className="size-3.5" />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    );
  },
);
