"use client";

import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { StateIllustration } from "./state-illustration";

interface ErrorStateProps {
  title?: string;
  description?: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function ErrorState({
  title = "O trem parou no meio do caminho",
  description = "Não conseguimos carregar estas informações agora. Verifique sua conexão e tente de novo.",
  onRetry,
  retrying,
  action,
  compact,
  className,
}: ErrorStateProps) {
  return (
    <div role="alert" className={cn("mx-auto flex max-w-md flex-col items-center gap-4 text-center", compact ? "py-6" : "py-12", className)}>
      {compact ? null : <StateIllustration art="train" />}
      <div className="flex flex-col gap-1.5">
        <h2 className="font-serif text-2xl font-bold text-forest-900">{title}</h2>
        <p className="text-base text-ink-soft">{description}</p>
      </div>
      <div className="mt-1 flex flex-wrap justify-center gap-3">
        {onRetry ? (
          <Button variant="paper" onClick={onRetry} loading={retrying} loadingText="Tentando de novo…">
            <RotateCcw aria-hidden="true" />
            Tentar novamente
          </Button>
        ) : null}
        {action}
      </div>
    </div>
  );
}
