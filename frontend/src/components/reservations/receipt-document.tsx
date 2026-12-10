"use client";

import type { ReceiptView, ReservationDetail } from "@viajar/contracts";
import { Printer } from "lucide-react";
import { Brand } from "@/components/shell/brand";
import { Button } from "@/components/ui/button";
import { maskedCard, readCardBrand } from "@/features/payments/card-format";
import { paymentMethodLabel } from "@/features/reservations/format";
import { peopleLabel, scheduleLabel } from "@/features/reservations/schedule";
import { formatCents, formatDateTime } from "@/lib/format";

const printStyles = `
@media print {
  @page { margin: 14mm; }
  html, body { background: #fff !important; }
  body * { visibility: hidden !important; }
  .receipt-print, .receipt-print * { visibility: visible !important; }
  .receipt-print { position: absolute; inset: 0 auto auto 0; width: 100%; box-shadow: none !important; border: 0 !important; border-radius: 0 !important; background: #fff !important; }
  .receipt-print .receipt-no-print { display: none !important; }
}
`;

type SnapshotRecord = Record<string, unknown>;

function record(value: unknown): SnapshotRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as SnapshotRecord) : {};
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function cents(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

interface SnapshotItem {
  label: string;
  quantity: number;
  totalCents: number;
}

function snapshotItems(value: unknown): SnapshotItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => {
    const item = record(entry);
    return { label: text(item.label) ?? "Item", quantity: cents(item.quantity) ?? 1, totalCents: cents(item.totalCents) ?? 0 };
  });
}

const fallbackDisclaimer = "Este comprovante registra a reserva na plataforma Viajar+ e não é nota fiscal nem comprovante bancário.";

export function ReceiptDocument({ receipt, reservation }: { receipt: ReceiptView; reservation: ReservationDetail }) {
  const snapshot = record(receipt.snapshot);
  const payer = record(snapshot.payer);
  const listing = record(snapshot.listing);
  const partner = record(snapshot.partner);
  const amounts = record(snapshot.amounts);
  const payment = record(snapshot.payment);
  const policy = record(snapshot.cancellationPolicy);
  const items = snapshotItems(snapshot.items);
  const lines = items.length > 0 ? items : reservation.items.map((item) => ({ label: item.label, quantity: item.quantity, totalCents: item.lineTotalCents }));
  const methodCode = text(payment.method);
  const method = text(payment.methodLabel) ?? (methodCode && methodCode in paymentMethodLabel ? paymentMethodLabel[methodCode as keyof typeof paymentMethodLabel] : null);
  const discount = cents(amounts.discountCents) ?? reservation.discountCents;
  const cardDigits = text(payment.cardLastDigits);

  return (
    <article id="comprovante" aria-labelledby="receipt-title" className="receipt-print scroll-mt-24 rounded-sheet border border-cream-500/80 bg-cream-50 p-6 shadow-[var(--shadow-paper)] sm:p-8">
      <style>{printStyles}</style>
      <header className="flex flex-col gap-4 border-b-2 border-dashed border-cream-500 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Brand />
          <h2 id="receipt-title" className="font-serif text-[1.5rem] font-bold text-forest-900">
            Comprovante de reserva
          </h2>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-[0.95rem] sm:text-right">
          <dt className="text-ink-muted">Número</dt>
          <dd className="whitespace-nowrap font-mono font-semibold text-forest-900">{receipt.number}</dd>
          <dt className="text-ink-muted">Reserva</dt>
          <dd className="font-mono font-semibold text-forest-900">{receipt.reservationCode}</dd>
          <dt className="text-ink-muted">Emitido em</dt>
          <dd className="text-forest-900">{formatDateTime(receipt.issuedAt)}</dd>
        </dl>
      </header>

      <div className="grid gap-5 py-5 sm:grid-cols-2">
        <section aria-label="Serviço" className="flex flex-col gap-1">
          <h3 className="text-[0.85rem] font-semibold uppercase tracking-wider text-ink-muted">Serviço</h3>
          <p className="font-serif text-lg font-bold text-forest-900">{text(listing.name) ?? reservation.listing.name}</p>
          <p className="text-ink-soft">{text(listing.location) ?? reservation.listing.destinationName}</p>
          {text(partner.tradeName) ? <p className="text-ink-soft">Parceiro: {text(partner.tradeName)}</p> : null}
          <p className="text-ink-soft">
            {scheduleLabel(reservation)} · {peopleLabel(reservation)}
          </p>
        </section>
        <section aria-label="Pagador" className="flex flex-col gap-1">
          <h3 className="text-[0.85rem] font-semibold uppercase tracking-wider text-ink-muted">Pagador</h3>
          <p className="font-semibold text-forest-900">{text(payer.name) ?? reservation.customer?.name}</p>
          <p className="text-ink-soft">{text(payer.email) ?? reservation.customer?.email}</p>
          {method ? (
            <p className="text-ink-soft">
              {method}
              {cardDigits ? ` · ${maskedCard(cardDigits, readCardBrand(payment.cardBrand))}` : ""}
            </p>
          ) : null}
          {text(payment.reference) ? <p className="font-mono text-[0.9rem] text-ink-muted">Ref. {text(payment.reference)}</p> : null}
        </section>
      </div>

      <table className="w-full border-collapse text-[0.98rem]">
        <caption className="sr-only">Itens da reserva</caption>
        <thead>
          <tr className="border-b border-cream-500 text-left text-[0.85rem] uppercase tracking-wider text-ink-muted">
            <th scope="col" className="py-2 font-semibold">
              Descrição
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Qtd.
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Valor
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={`${line.label}-${index}`} className="border-b border-dashed border-cream-500/80">
              <td className="py-2 pr-3 text-ink-soft">{line.label}</td>
              <td className="py-2 text-right tabular-nums">{line.quantity}</td>
              <td className="py-2 text-right tabular-nums">{formatCents(line.totalCents)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {discount > 0 ? (
            <tr>
              <th scope="row" colSpan={2} className="pt-3 text-right font-medium text-moss-700">
                Desconto{text(amounts.couponCode) ? ` (${text(amounts.couponCode)})` : ""}
              </th>
              <td className="pt-3 text-right tabular-nums text-moss-700">− {formatCents(discount)}</td>
            </tr>
          ) : null}
          <tr>
            <th scope="row" colSpan={2} className="pt-3 text-right font-serif text-lg font-bold text-forest-900">
              Total pago
            </th>
            <td className="pt-3 text-right font-serif text-lg font-bold tabular-nums text-forest-900">
              {formatCents(cents(amounts.paidCents) ?? cents(amounts.totalCents) ?? reservation.paidCents)}
            </td>
          </tr>
        </tfoot>
      </table>

      {text(policy.description) ? <p className="mt-5 text-[0.92rem] text-ink-soft">Política de cancelamento: {text(policy.description)}</p> : null}

      <footer className="mt-5 flex flex-col gap-4 border-t-2 border-dashed border-cream-500 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-prose text-[0.9rem] font-medium text-ink-muted">{text(snapshot.disclaimer) ?? fallbackDisclaimer}</p>
        <Button variant="paper" onClick={() => window.print()} className="receipt-no-print shrink-0">
          <Printer aria-hidden="true" />
          Imprimir comprovante
        </Button>
      </footer>
    </article>
  );
}
