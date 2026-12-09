"use client";

import { daysBetween, type PartnerUnit } from "@viajar/contracts";
import { addMonths, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Lock, LockOpen, RotateCcw, Tag, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { MoneyInput } from "@/components/partner/money-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Label } from "@/components/ui/label";
import { QueryError } from "@/components/ui/query-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { formatCents, formatLongDate, pluralize, toIsoDate } from "@/lib/format";
import { useAccommodationsQuery, useUnitAvailabilityQuery, useUnitsQuery, useUpdateAvailabilityMutation } from "../hooks";
import { AvailabilityCalendar, monthFromParam, type DateRangeSelection } from "./availability-calendar";

function RangeActions({ unit, selection, onClear }: { unit: PartnerUnit; selection: DateRangeSelection; onClear: () => void }) {
  const mutation = useUpdateAvailabilityMutation(unit.id);
  const [price, setPrice] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const days = daysBetween(selection.from, selection.to) + 1;
  const period =
    selection.from === selection.to ? formatLongDate(selection.from) : `${format(parseISO(selection.from), "d MMM", { locale: ptBR })} a ${format(parseISO(selection.to), "d MMM yyyy", { locale: ptBR })}`;

  const run = (action: string, input: { priceCents?: number | null; closed?: boolean }, success: string) => {
    setPendingAction(action);
    mutation.mutate(
      { input: { from: selection.from, to: selection.to, ...input }, basePriceCents: unit.basePriceCents },
      {
        onSuccess: (result) => toast.success(`${success} ${pluralize(result.updatedDays, "dia atualizado", "dias atualizados")}.`),
        onError: (error) => toast.error(`${errorMessage(error)} As datas voltaram ao estado anterior.`),
        onSettled: () => setPendingAction(null),
      },
    );
  };

  return (
    <section aria-label="Alterar período selecionado" className="paper-light flex flex-col gap-4 rounded-sheet border border-moss-600/40 p-5 shadow-[var(--shadow-paper)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.9rem] font-semibold text-moss-700">Período selecionado</p>
          <p className="font-serif text-xl font-bold text-forest-900">{period}</p>
          <p className="text-[0.95rem] text-ink-muted">{pluralize(days, "dia", "dias")} · {unit.name}</p>
        </div>
        <IconButton label="Limpar seleção" size="sm" onClick={onClear}>
          <X aria-hidden="true" />
        </IconButton>
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (price === null || pendingAction) return;
          run("price", { priceCents: price }, "Diária especial aplicada:");
        }}
      >
        <Label htmlFor="range-price">Diária para estas datas</Label>
        <div className="flex gap-2">
          <MoneyInput id="range-price" value={price} onChange={setPrice} placeholder={formatCents(unit.basePriceCents).replace("R$", "").trim()} className="min-w-0" />
          <Button type="submit" variant="secondary" disabled={price === null || (Boolean(pendingAction) && pendingAction !== "price")} loading={pendingAction === "price"} className="shrink-0">
            <Tag aria-hidden="true" />
            Aplicar
          </Button>
        </div>
      </form>
      <div className="grid gap-2 border-t border-dashed border-cream-500 pt-4">
        <Button variant="paper" onClick={() => run("base", { priceCents: null }, "Diária base restaurada:")} loading={pendingAction === "base"} disabled={Boolean(pendingAction)}>
          <RotateCcw aria-hidden="true" />
          Voltar à diária base ({formatCents(unit.basePriceCents)})
        </Button>
        <Button variant="paper" onClick={() => run("close", { closed: true }, "Datas fechadas:")} loading={pendingAction === "close"} disabled={Boolean(pendingAction)}>
          <Lock aria-hidden="true" />
          Fechar para novas reservas
        </Button>
        <Button variant="paper" onClick={() => run("open", { closed: false }, "Datas reabertas:")} loading={pendingAction === "open"} disabled={Boolean(pendingAction)}>
          <LockOpen aria-hidden="true" />
          Reabrir datas
        </Button>
      </div>
      <p className="text-[0.9rem] text-ink-muted">Fechar datas não cancela reservas já confirmadas. Novas diárias valem só para reservas futuras.</p>
    </section>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.9rem] text-ink-soft" aria-label="Legenda">
      <li className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-1.5 w-6 rounded-pill bg-moss-600" />
        Ocupação do dia
      </li>
      <li className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-orange-500" />
        Tarifa especial
      </li>
      <li className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="size-4 rounded-xs border border-cream-500 bg-[repeating-linear-gradient(135deg,var(--color-cream-200),var(--color-cream-200)_3px,var(--color-cream-400)_3px,var(--color-cream-400)_6px)]" />
        Fechado
      </li>
      <li className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="size-4 rounded-xs border border-cream-500 bg-terracotta-100" />
        Lotado
      </li>
    </ul>
  );
}

export function AvailabilityScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [today] = useState(() => toIsoDate(new Date()));
  const month = monthFromParam(searchParams.get("mes"), parseISO(today));
  const from = toIsoDate(startOfMonth(month));
  const to = toIsoDate(endOfMonth(month));
  const accommodations = useAccommodationsQuery({ status: undefined, page: 1, pageSize: 50 });
  const accommodationList = accommodations.data?.data ?? [];
  const accommodationId = searchParams.get("hospedagem") ?? accommodationList[0]?.id;
  const units = useUnitsQuery(accommodationId);
  const unitList = units.data?.data ?? [];
  const unitParam = searchParams.get("acomodacao");
  const unit = unitList.find((item) => item.id === unitParam) ?? unitList[0];
  const calendar = useUnitAvailabilityQuery(unit?.id, from, to);
  const [anchor, setAnchor] = useState<string | null>(null);
  const [selection, setSelection] = useState<DateRangeSelection | null>(null);

  const setParams = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    setSelection(null);
    setAnchor(null);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const onSelectDay = (date: string) => {
    if (!anchor || selection) {
      setAnchor(date);
      setSelection(null);
      return;
    }
    setSelection(date < anchor ? { from: date, to: anchor } : { from: anchor, to: date });
  };

  if (accommodations.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-24 rounded-sheet" />
        <Skeleton className="h-[30rem] rounded-sheet" />
      </div>
    );
  }
  if (accommodations.isError) return <QueryError error={accommodations.error} onRetry={() => void accommodations.refetch()} retrying={accommodations.isFetching} />;
  if (accommodationList.length === 0) {
    return (
      <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
        <EmptyState
          art="araucaria"
          title="Nenhuma hospedagem para o calendário"
          description="Cadastre uma hospedagem e suas acomodações para controlar preços e datas fechadas aqui."
          action={
            <Link href="/parceiro/hospedagens/novo" className={buttonVariants({ variant: "primary" })}>
              Cadastrar hospedagem
            </Link>
          }
        />
      </div>
    );
  }

  const monthLabel = format(month, "MMMM 'de' yyyy", { locale: ptBR });
  const canGoBack = toIsoDate(endOfMonth(addMonths(month, -1))) >= today;

  return (
    <div className="flex flex-col gap-5">
      <div className="paper-light grid gap-4 rounded-sheet border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:grid-cols-2 sm:p-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="availability-accommodation">Hospedagem</Label>
          <Select value={accommodationId} onValueChange={(value) => setParams({ hospedagem: value, acomodacao: null })}>
            <SelectTrigger id="availability-accommodation">
              <SelectValue placeholder="Escolha a hospedagem" />
            </SelectTrigger>
            <SelectContent>
              {accommodationList.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="availability-unit">Acomodação</Label>
          <Select value={unit?.id ?? ""} onValueChange={(value) => setParams({ acomodacao: value })} disabled={units.isPending || unitList.length === 0}>
            <SelectTrigger id="availability-unit">
              <SelectValue placeholder={units.isPending ? "Carregando…" : "Sem acomodações"} />
            </SelectTrigger>
            <SelectContent>
              {unitList.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name} · {pluralize(item.quantity, "unidade", "unidades")}
                  {item.active ? "" : " (fora da venda)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {units.isError ? (
        <QueryError error={units.error} onRetry={() => void units.refetch()} retrying={units.isFetching} compact />
      ) : !units.isPending && unitList.length === 0 ? (
        <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
          <EmptyState
            art="gralha"
            title="Esta hospedagem ainda não tem acomodações"
            description="O calendário funciona por tipo de acomodação. Cadastre ao menos um para definir preços e datas."
            action={
              <Link href={`/parceiro/hospedagens/${accommodationId}/acomodacoes`} className={buttonVariants({ variant: "primary" })}>
                Cadastrar acomodação
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-label="Calendário do mês" className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-3 shadow-[var(--shadow-paper)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <IconButton label="Mês anterior" variant="paper" size="sm" disabled={!canGoBack} onClick={() => setParams({ mes: format(addMonths(month, -1), "yyyy-MM") })}>
                <ChevronLeft aria-hidden="true" />
              </IconButton>
              <h2 className="font-serif text-xl font-bold first-letter:uppercase text-forest-900 sm:text-2xl" aria-live="polite">
                {monthLabel}
              </h2>
              <IconButton label="Próximo mês" variant="paper" size="sm" onClick={() => setParams({ mes: format(addMonths(month, 1), "yyyy-MM") })}>
                <ChevronRight aria-hidden="true" />
              </IconButton>
            </div>
            {calendar.isError && !calendar.data ? (
              <QueryError error={calendar.error} onRetry={() => void calendar.refetch()} retrying={calendar.isFetching} compact />
            ) : calendar.isPending ? (
              <Skeleton className="h-[26rem] rounded-card" />
            ) : (
              <AvailabilityCalendar
                month={month}
                days={calendar.data?.days ?? []}
                today={today}
                selection={selection}
                anchor={anchor}
                loading={calendar.isFetching}
                onSelectDay={onSelectDay}
              />
            )}
            <Legend />
          </section>
          <div className="flex flex-col gap-4 lg:sticky lg:top-6">
            {unit && selection ? (
              <RangeActions
                key={`${selection.from}-${selection.to}`}
                unit={unit}
                selection={selection}
                onClear={() => {
                  setSelection(null);
                  setAnchor(null);
                }}
              />
            ) : (
              <section aria-label="Como usar o calendário" className="rounded-sheet border border-dashed border-moss-600/50 bg-moss-100/50 p-5">
                <p className="font-serif text-lg font-bold text-forest-900">{anchor ? "Agora toque no último dia" : "Selecione um período"}</p>
                <p className="mt-1 text-[0.97rem] text-moss-800">
                  {anchor
                    ? `Início em ${formatLongDate(anchor)}. Toque no mesmo dia para alterar só ele.`
                    : "Toque no primeiro e no último dia para definir uma diária especial, fechar ou reabrir as datas."}
                </p>
              </section>
            )}
            {unit ? (
              <div className="rounded-card border border-cream-500/80 bg-cream-50 p-4 text-[0.95rem] text-ink-soft">
                <p className="font-semibold text-forest-900">{unit.name}</p>
                <p>
                  Diária base {formatCents(unit.basePriceCents)} · {pluralize(unit.quantity, "unidade", "unidades")} · até {pluralize(unit.capacity, "hóspede", "hóspedes")}
                </p>
                {!unit.active ? <p className="mt-1 font-medium text-warning-800">Esta acomodação está fora da venda.</p> : null}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
