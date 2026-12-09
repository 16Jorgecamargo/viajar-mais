"use client";

import type { MonthlyRevenue } from "@viajar/contracts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps, type TooltipValueType } from "recharts";
import { formatCents } from "@/lib/format";

const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

function monthLabel(month: string, pattern: string): string {
  return format(parseISO(`${month}-01`), pattern, { locale: ptBR });
}

function RevenueTooltip({ active, payload }: TooltipContentProps<TooltipValueType, string | number>) {
  const row = payload?.[0]?.payload as MonthlyRevenue | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-field border border-cream-500 bg-cream-50 px-3.5 py-2.5 text-[0.92rem] shadow-[var(--shadow-float)]">
      <p className="font-semibold first-letter:uppercase text-forest-900">{monthLabel(row.month, "MMMM 'de' yyyy")}</p>
      <p className="text-ink-soft">
        Líquido <strong className="tabular-nums text-forest-900">{formatCents(row.netCents)}</strong>
      </p>
      <p className="text-ink-muted">
        Recebido {formatCents(row.chargesCents)} · Reembolsado {formatCents(row.refundsCents)}
      </p>
    </div>
  );
}

export function RevenueChart({ data }: { data: MonthlyRevenue[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-56 w-full" role="img" aria-label="Faturamento simulado líquido por mês nos últimos seis meses">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="var(--color-cream-400)" strokeDasharray="0" />
            <XAxis
              dataKey="month"
              tickFormatter={(value: string) => monthLabel(value, "MMM")}
              tickLine={false}
              axisLine={{ stroke: "var(--color-cream-500)" }}
              tick={{ fill: "var(--color-ink-muted)", fontSize: 13 }}
            />
            <YAxis
              tickFormatter={(value: number) => `R$ ${compact.format(value / 100)}`}
              tickLine={false}
              axisLine={false}
              width={78}
              tick={{ fill: "var(--color-ink-muted)", fontSize: 12 }}
            />
            <Tooltip content={RevenueTooltip} cursor={{ fill: "var(--color-moss-100)", opacity: 0.7 }} />
            <Bar dataKey="netCents" fill="var(--color-moss-600)" radius={[4, 4, 0, 0]} maxBarSize={44} activeBar={{ fill: "var(--color-moss-700)" }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-[0.92rem] text-ink-soft">
        <summary className="cursor-pointer font-semibold text-petrol-700">Ver valores em tabela</summary>
        <table className="mt-2 w-full text-left">
          <caption className="sr-only">Faturamento por mês</caption>
          <thead>
            <tr className="border-b border-cream-500 text-ink-muted">
              <th scope="col" className="py-1.5 font-semibold">Mês</th>
              <th scope="col" className="py-1.5 text-right font-semibold">Recebido</th>
              <th scope="col" className="py-1.5 text-right font-semibold">Reembolsos</th>
              <th scope="col" className="py-1.5 text-right font-semibold">Líquido</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.month} className="border-b border-cream-300 last:border-0">
                <td className="py-1.5 first-letter:uppercase">{monthLabel(row.month, "MMMM yyyy")}</td>
                <td className="py-1.5 text-right tabular-nums">{formatCents(row.chargesCents)}</td>
                <td className="py-1.5 text-right tabular-nums">{formatCents(row.refundsCents)}</td>
                <td className="py-1.5 text-right font-semibold tabular-nums text-forest-900">{formatCents(row.netCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
