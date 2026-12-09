"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api-error";

export function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Carregando anúncio">
      <Skeleton className="h-44 w-full rounded-sheet" />
      <Skeleton className="h-12 w-80 max-w-full rounded-pill" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-[28rem] rounded-sheet" />
        <Skeleton className="h-72 rounded-sheet" />
      </div>
    </div>
  );
}

export function EditorError({ error, onRetry, retrying, listHref, noun }: { error: unknown; onRetry: () => void; retrying: boolean; listHref: string; noun: string }) {
  if (isApiError(error) && error.status === 404) {
    return (
      <NotFoundState
        title={`${noun} não encontrada`}
        description="Este anúncio não existe ou não pertence à sua conta de parceiro."
        action={
          <Link href={listHref} className={buttonVariants({ variant: "primary" })}>
            Voltar para a lista
          </Link>
        }
      />
    );
  }
  return <QueryError error={error} onRetry={onRetry} retrying={retrying} />;
}
