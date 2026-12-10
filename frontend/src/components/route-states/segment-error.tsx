"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ErrorState } from "@/components/ui/error-state";

interface SegmentErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  homeHref: string;
  homeLabel: string;
}

export function SegmentError({ error, reset, homeHref, homeLabel }: SegmentErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-[50dvh] items-center justify-center px-5">
      <ErrorState
        description="Algo deu errado ao montar esta tela. Tente de novo; se continuar, volte e siga por outro caminho."
        onRetry={reset}
        action={
          <Link href={homeHref} className="inline-flex h-11 items-center rounded-pill px-6 font-medium text-forest-900 hover:bg-forest-900/8">
            {homeLabel}
          </Link>
        }
      />
    </div>
  );
}
