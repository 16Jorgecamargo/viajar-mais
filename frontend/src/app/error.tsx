"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/error-state";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-[70dvh] items-center justify-center px-5">
      <ErrorState
        title="O trem saiu dos trilhos"
        description="Algo deu errado ao montar esta página. Tente novamente; se continuar, volte ao início e siga por outro caminho."
        onRetry={reset}
        action={
          <a href="/" className="inline-flex h-11 items-center rounded-pill px-6 font-medium text-forest-900 hover:bg-forest-900/8">
            Voltar ao início
          </a>
        }
      />
    </div>
  );
}
