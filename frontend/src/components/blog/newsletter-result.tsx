"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Postmark, Stamp } from "@/components/art/stamp";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { QueryError } from "@/components/ui/query-error";
import { isApiError } from "@/lib/api-error";
import { useNewsletterTokenQuery } from "@/features/content/hooks";
import type { NewsletterAction } from "@/features/content/keys";

const tokenPattern = /^[a-f0-9]{64}$/;

const copy: Record<NewsletterAction, { loading: string; title: string; fallback: string; invalidTitle: string }> = {
  confirm: {
    loading: "Confirmando sua inscrição…",
    title: "Inscrição confirmada",
    fallback: "A partir de agora você recebe as novidades e promoções da Viajar+.",
    invalidTitle: "Este link de confirmação não vale mais",
  },
  unsubscribe: {
    loading: "Cancelando sua inscrição…",
    title: "Inscrição cancelada",
    fallback: "Você não vai mais receber nossos e-mails de novidades.",
    invalidTitle: "Este link de cancelamento não vale mais",
  },
};

export function NewsletterResult({ action }: { action: NewsletterAction }) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("token")?.trim().toLowerCase() ?? "";
  const token = tokenPattern.test(raw) ? raw : null;
  const query = useNewsletterTokenQuery(action, token);
  const text = copy[action];

  if (!token || (query.isError && isApiError(query.error) && (query.error.code === "INVALID_TOKEN" || query.error.code === "VALIDATION_FAILED" || query.error.status === 404))) {
    return (
      <EmptyState
        art="capybara"
        title={text.invalidTitle}
        description={
          token
            ? isApiError(query.error)
              ? query.error.message
              : "O link pode ter expirado ou sido substituído por um mais novo."
            : "O endereço está incompleto. Abra o link direto do e-mail que enviamos."
        }
        action={
          <a href="/#newsletter" className={buttonVariants({ variant: "primary" })}>
            Inscrever de novo
          </a>
        }
      />
    );
  }
  if (query.isPending) return <GralhaLoader className="py-16" label={text.loading} />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;

  const confirmed = query.data.status === "confirmed";
  return (
    <div role="status" className="mx-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
      {confirmed ? <Stamp label="Selo de inscrição confirmada" /> : <Postmark />}
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-[2rem] leading-tight text-forest-900">{confirmed ? copy.confirm.title : query.data.status === "unsubscribed" ? copy.unsubscribe.title : text.title}</h2>
        <p className="text-[1.05rem] text-ink-soft">{query.data.message || text.fallback}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
          Explorar o Paraná
        </Link>
        <Link href="/blog" className={buttonVariants({ variant: "paper" })}>
          Ler o blog
        </Link>
      </div>
    </div>
  );
}
