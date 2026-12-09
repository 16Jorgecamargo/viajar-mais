import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { StateIllustration, type StateArt } from "./state-illustration";

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  art?: StateArt;
  compact?: boolean;
  className?: string;
}

export function EmptyState({ title, description, action, art = "gralha", compact, className }: EmptyStateProps) {
  return (
    <div className={cn("mx-auto flex max-w-md flex-col items-center gap-4 text-center", compact ? "py-6" : "py-12", className)}>
      {compact ? null : <StateIllustration art={art} />}
      <div className="flex flex-col gap-1.5">
        <h2 className="font-serif text-2xl font-bold text-forest-900">{title}</h2>
        {description ? <p className="text-base text-ink-soft">{description}</p> : null}
      </div>
      {action ? <div className="mt-1 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}
