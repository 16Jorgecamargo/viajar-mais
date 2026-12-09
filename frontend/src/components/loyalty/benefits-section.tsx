"use client";

import type { BenefitView, CouponView } from "@viajar/contracts";
import { Check, Copy, Gift } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Postmark } from "@/components/art/stamp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-field";
import { Panel } from "@/components/ui/panel";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { useBenefitsQuery, useLoyaltyAccountQuery, useRedeemBenefitMutation } from "@/features/loyalty/hooks";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber } from "@/lib/format";
import { discountLabel } from "./tier-meta";

export function CopyCodeButton({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="paper"
      size="sm"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          toast.success(`Cupom ${code} copiado.`);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("Não foi possível copiar. Selecione o código e copie manualmente.");
        }
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Copiado" : "Copiar código"}
    </Button>
  );
}

function redeemErrorMessage(error: unknown): string {
  if (isApiError(error) && error.code === "INSUFFICIENT_POINTS") return "Seus pontos ainda não são suficientes para este benefício. Conclua mais uma viagem e volte aqui.";
  if (isApiError(error)) return error.message;
  return "Não foi possível resgatar agora. Tente novamente em instantes.";
}

function RedeemDialog({ benefit, balance, onClose }: { benefit: BenefitView | null; balance: number; onClose: () => void }) {
  const redeem = useRedeemBenefitMutation();
  const [coupon, setCoupon] = useState<CouponView | null>(null);
  const open = Boolean(benefit);

  function close() {
    onClose();
    window.setTimeout(() => {
      setCoupon(null);
      redeem.reset();
    }, 200);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : close())}>
      <DialogContent>
        {coupon ? (
          <>
            <DialogHeader>
              <DialogTitle>Benefício resgatado</DialogTitle>
              <DialogDescription>Use este cupom no campo de desconto quando for reservar. Ele também fica guardado logo abaixo, em Seus cupons.</DialogDescription>
            </DialogHeader>
            <div className="relative flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-terracotta-600/60 bg-orange-100/40 px-5 py-6">
              <Postmark className="pointer-events-none absolute -right-12 -top-12 scale-[0.45] opacity-70" />
              <span className="text-[0.9rem] font-semibold uppercase tracking-wide text-terracotta-800">Seu cupom</span>
              <output className="select-all break-all text-center font-mono text-[1.7rem] font-bold tracking-wider text-forest-900" aria-live="polite">
                {coupon.code}
              </output>
              <span className="text-center text-[0.95rem] text-ink-soft">
                {discountLabel(coupon.discountType, coupon.discountValue)}
                {coupon.validUntil ? ` · válido até ${formatDate(coupon.validUntil)}` : ""}
              </span>
              <CopyCodeButton code={coupon.code} />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">Pronto</Button>
              </DialogClose>
            </DialogFooter>
          </>
        ) : benefit ? (
          <>
            <DialogHeader>
              <DialogTitle>Resgatar {benefit.name.toLowerCase()}?</DialogTitle>
              <DialogDescription>
                Vamos trocar {formatNumber(benefit.costPoints)} pontos por um cupom de {discountLabel(benefit.discountType, benefit.discountValue)}. Depois do resgate, os pontos não voltam para o saldo.
              </DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-2 gap-3 rounded-field border border-cream-500 bg-cream-50 p-4 text-[0.98rem]">
              <dt className="text-ink-muted">Saldo atual</dt>
              <dd className="text-right font-semibold tabular-nums text-forest-900">{formatNumber(balance)} pts</dd>
              <dt className="text-ink-muted">Custo</dt>
              <dd className="text-right font-semibold tabular-nums text-terracotta-700">− {formatNumber(benefit.costPoints)} pts</dd>
              <dt className="border-t border-dashed border-cream-500 pt-2 text-ink-muted">Saldo depois</dt>
              <dd className="border-t border-dashed border-cream-500 pt-2 text-right font-semibold tabular-nums text-forest-900">
                {formatNumber(Math.max(0, balance - benefit.costPoints))} pts
              </dd>
            </dl>
            <FormAlert message={redeem.isError ? redeemErrorMessage(redeem.error) : null} />
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Agora não</Button>
              </DialogClose>
              <Button
                loading={redeem.isPending}
                loadingText="Resgatando…"
                onClick={() => redeem.mutate(benefit.id, { onSuccess: (result) => setCoupon(result.coupon) })}
              >
                <Gift aria-hidden="true" />
                Confirmar resgate
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function BenefitsSection() {
  const benefits = useBenefitsQuery();
  const account = useLoyaltyAccountQuery();
  const [selected, setSelected] = useState<BenefitView | null>(null);
  const balance = account.data?.balance ?? 0;
  const list = (benefits.data ?? []).filter((benefit) => benefit.active).sort((a, b) => a.costPoints - b.costPoints);

  let content;
  if (benefits.isPending) {
    content = (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-card" />
        ))}
      </div>
    );
  } else if (benefits.isError) {
    content = <QueryError compact error={benefits.error} onRetry={() => void benefits.refetch()} retrying={benefits.isFetching} />;
  } else if (list.length === 0) {
    content = <EmptyState compact art="map" title="Nenhum benefício disponível agora" description="A equipe Viajar+ está preparando novas trocas. Seus pontos continuam guardados." />;
  } else {
    content = (
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {list.map((benefit) => {
          const affordable = balance >= benefit.costPoints;
          const missing = benefit.costPoints - balance;
          return (
            <li
              key={benefit.id}
              className={cn(
                "flex flex-col gap-3 rounded-card border bg-cream-50 p-4 shadow-[var(--shadow-paper)]",
                affordable ? "border-moss-600/40" : "border-cream-500/80",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-serif text-[1.15rem] font-bold leading-tight text-forest-900">{benefit.name}</h3>
                  <p className="text-[0.95rem] text-ink-soft">{benefit.description}</p>
                </div>
                <span className="shrink-0 rounded-[0.5rem_0.5rem_0.5rem_0.15rem] bg-forest-900 px-2.5 py-1 text-[0.88rem] font-semibold tabular-nums text-cream-200">
                  {formatNumber(benefit.costPoints)} pts
                </span>
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-cream-500 pt-3">
                <span className="text-[0.9rem] font-medium text-moss-800">{discountLabel(benefit.discountType, benefit.discountValue)}</span>
                {affordable ? (
                  <Button size="sm" onClick={() => setSelected(benefit)} aria-label={`Resgatar ${benefit.name}`}>
                    Resgatar
                  </Button>
                ) : (
                  <Button size="sm" variant="paper" onClick={() => setSelected(benefit)} aria-label={`Resgatar ${benefit.name}, faltam ${missing} pontos`}>
                    Faltam {formatNumber(missing)} pts
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Panel id="benefits" title="Trocar pontos" description="Cada benefício vira um cupom pessoal para usar na próxima reserva.">
      {content}
      <RedeemDialog benefit={selected} balance={balance} onClose={() => setSelected(null)} />
    </Panel>
  );
}
