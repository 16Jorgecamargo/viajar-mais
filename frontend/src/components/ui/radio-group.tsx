"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { forwardRef, useId, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";

export const RadioGroup = forwardRef<ComponentRef<typeof RadioGroupPrimitive.Root>, ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>>(
  function RadioGroup({ className, ...props }, ref) {
    return <RadioGroupPrimitive.Root ref={ref} className={cn("grid gap-2.5", className)} {...props} />;
  },
);

export const RadioGroupItem = forwardRef<ComponentRef<typeof RadioGroupPrimitive.Item>, ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>>(
  function RadioGroupItem({ className, ...props }, ref) {
    return (
      <RadioGroupPrimitive.Item
        ref={ref}
        className={cn(
          "peer grid size-[1.375rem] shrink-0 place-items-center rounded-full border-[1.5px] border-cream-600 bg-cream-50 shadow-[var(--shadow-inset-field)] transition-colors hover:border-forest-700 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-terracotta-600",
          className,
        )}
        {...props}
      >
        <RadioGroupPrimitive.Indicator className="size-2.5 rounded-full bg-terracotta-600 shadow-[inset_0_1px_1px_rgb(255_200_150/0.6)]" />
      </RadioGroupPrimitive.Item>
    );
  },
);

interface ChoiceProps {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function RadioChoice({ value, label, description, disabled }: ChoiceProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 rounded-field border border-cream-500 bg-cream-50 px-4 py-3 transition-colors hover:border-cream-600 has-[[data-state=checked]]:border-terracotta-600 has-[[data-state=checked]]:bg-terracotta-100/40 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
    >
      <RadioGroupItem id={id} value={value} disabled={disabled} className="mt-0.5" />
      <span className="flex flex-col">
        <span className="font-semibold text-forest-900">{label}</span>
        {description ? <span className="text-[0.95rem] text-ink-muted">{description}</span> : null}
      </span>
    </label>
  );
}
