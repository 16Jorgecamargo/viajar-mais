"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { errorMessage, isApiError } from "@/lib/api-error";
import { buttonVariants } from "./button";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { Forbidden } from "./forbidden";

interface QueryErrorProps {
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  title?: string;
  compact?: boolean;
  className?: string;
}

export function QueryError({ error, onRetry, retrying, title, compact, className }: QueryErrorProps) {
  const pathname = usePathname();
  if (isApiError(error) && error.status === 403) return <Forbidden className={className} />;
  if (isApiError(error) && error.status === 401) {
    return (
      <EmptyState
        art="capybara"
        compact={compact}
        className={className}
        title="Sua sessão terminou"
        description="Por segurança, entre de novo para continuar de onde parou."
        action={
          <Link href={`/entrar?next=${encodeURIComponent(pathname)}`} className={buttonVariants({ variant: "primary" })}>
            Entrar novamente
          </Link>
        }
      />
    );
  }
  return (
    <ErrorState
      title={title}
      description={isApiError(error) && !error.isNetwork ? errorMessage(error) : undefined}
      onRetry={onRetry}
      retrying={retrying}
      compact={compact}
      className={className}
    />
  );
}
