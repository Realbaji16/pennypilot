"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils";

interface Point {
  label?: string;
  month?: string;
  date?: string;
  value?: number;
  amount?: number;
  net?: number;
}

interface TrendChartProps {
  data: Point[];
  currency: string;
  type?: "line" | "bar";
  dataKey?: string;
  xKey?: string;
  color?: string;
  height?: number;
}

export function TrendChart({
  data,
  currency,
  type = "line",
  dataKey = "value",
  xKey = "label",
  color = "#3F6B4E",
  height = 260,
}: TrendChartProps) {
  const common = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
      <XAxis dataKey={xKey} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
      <YAxis
        stroke="hsl(var(--muted-foreground))"
        fontSize={12}
        tickLine={false}
        axisLine={false}
        tickFormatter={(v) => formatCompactCurrency(v, currency)}
      />
      <Tooltip formatter={(value: number) => formatCurrency(value, currency)} contentStyle={{ borderRadius: 8 }} />
    </>
  );

  return (
    <ResponsiveContainer width="100%" height={height}>
      {type === "bar" ? (
        <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          {common}
          <Bar dataKey={dataKey} fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      ) : (
        <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          {common}
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} dot={false} />
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}
