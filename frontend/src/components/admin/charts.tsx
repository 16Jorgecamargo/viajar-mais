"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface ChartPoint {
  key: string;
  label: string;
  value: number;
  details?: { label: string; value: string }[];
}

interface ColumnChartProps {
  data: ChartPoint[];
  title: string;
  formatValue: (value: number) => string;
  formatAxis?: (value: number) => string;
  color?: string;
  height?: number;
  tickInterval?: number | "preserveStartEnd";
  className?: string;
  summary?: ReactNode;
}

const inkMuted = "#6b5839";
const gridColor = "#e9c99a";

function ChartTooltip({ active, payload, formatValue }: TooltipContentProps<number, string> & { formatValue: (value: number) => string }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as ChartPoint | undefined;
  if (!point) return null;
  return (
    <div className="relief-forest rounded-sm px-3 py-2 text-[0.9rem] text-cream-200 shadow-[var(--shadow-float)]">
      <p className="font-semibold text-cream-50">{point.label}</p>
      <p className="tabular-nums">{formatValue(point.value)}</p>
      {point.details?.map((detail) => (
        <p key={detail.label} className="tabular-nums text-cream-200/80">
          {detail.label}: {detail.value}
        </p>
      ))}
    </div>
  );
}

export function ColumnChart({ data, title, formatValue, formatAxis, color = "#4f7a1f", height = 240, tickInterval = "preserveStartEnd", className, summary }: ColumnChartProps) {
  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      <figcaption className="sr-only">{title}</figcaption>
      {summary}
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap={data.length > 12 ? 2 : "28%"}>
            <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="0" strokeOpacity={0.7} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: gridColor }} tick={{ fill: inkMuted, fontSize: 12 }} interval={tickInterval} minTickGap={12} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: inkMuted, fontSize: 12 }}
              width={formatAxis ? 64 : 32}
              allowDecimals={false}
              tickFormatter={(value: number) => (formatAxis ? formatAxis(value) : String(value))}
            />
            <Tooltip cursor={{ fill: "rgb(10 58 44 / 0.08)" }} content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} formatValue={formatValue} />} />
            <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>
            {data.map((point) => (
              <tr key={point.key}>
                <th scope="row">{point.label}</th>
                <td>{formatValue(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
