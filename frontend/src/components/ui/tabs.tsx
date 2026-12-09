"use client";

import { motion, useReducedMotion } from "motion/react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { createContext, forwardRef, useContext, useId, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";
import { layoutSpring } from "@/lib/motion";

const TabsContext = createContext<{ value?: string; group: string }>({ group: "tabs" });

interface TabsProps extends ComponentPropsWithoutRef<typeof TabsPrimitive.Root> {
  value: string;
}

export function Tabs({ value, ...props }: TabsProps) {
  const group = useId();
  return (
    <TabsContext.Provider value={{ value, group }}>
      <TabsPrimitive.Root value={value} {...props} />
    </TabsContext.Provider>
  );
}

export const TabsList = forwardRef<ComponentRef<typeof TabsPrimitive.List>, ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(
  function TabsList({ className, ...props }, ref) {
    return (
      <TabsPrimitive.List
        ref={ref}
        className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-pill border border-cream-500 bg-cream-300/70 p-1 shadow-[var(--shadow-inset-field)] scrollbar-thin", className)}
        {...props}
      />
    );
  },
);

export const TabsTrigger = forwardRef<ComponentRef<typeof TabsPrimitive.Trigger>, ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(
  function TabsTrigger({ className, children, value, ...props }, ref) {
    const context = useContext(TabsContext);
    const reduceMotion = useReducedMotion();
    const active = context.value === value;
    return (
      <TabsPrimitive.Trigger
        ref={ref}
        value={value}
        className={cn(
          "relative inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-pill px-5 text-base font-medium text-ink-soft transition-colors hover:text-forest-900 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-white",
          className,
        )}
        {...props}
      >
        {active ? (
          <motion.span
            layoutId={`${context.group}-indicator`}
            transition={reduceMotion ? { duration: 0 } : layoutSpring}
            className="relief-forest absolute inset-0 rounded-pill shadow-[inset_0_1px_1px_rgb(255_255_255/0.18),0_2px_4px_rgb(6_40_31/0.35)]"
            aria-hidden="true"
          />
        ) : null}
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      </TabsPrimitive.Trigger>
    );
  },
);

export const TabsContent = forwardRef<ComponentRef<typeof TabsPrimitive.Content>, ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(
  function TabsContent({ className, ...props }, ref) {
    return <TabsPrimitive.Content ref={ref} className={cn("mt-5 outline-none data-[state=active]:[animation:overlay-in_220ms_ease-out]", className)} {...props} />;
  },
);
