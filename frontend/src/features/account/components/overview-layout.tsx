import type { ComponentProps, ReactNode } from "react";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/cn";

export function OverviewGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-1 gap-5 lg:grid-cols-12", className)}>{children}</div>;
}

export type OverviewSpan = "third" | "half" | "twoThirds" | "full";

const spanClass: Record<OverviewSpan, string> = {
  third: "lg:col-span-4",
  half: "lg:col-span-6",
  twoThirds: "lg:col-span-8",
  full: "lg:col-span-12",
};

type OverviewSectionProps = ComponentProps<typeof Panel> & { span?: OverviewSpan };

export function OverviewSection({ span = "half", className, ...props }: OverviewSectionProps) {
  return <Panel className={cn(spanClass[span], className)} {...props} />;
}
