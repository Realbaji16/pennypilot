"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils";
import type { MonthlyCashFlowPoint } from "@/types";

export function CashFlowChart({ data, currency }: { data: MonthlyCashFlowPoint[]; currency: string }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="income" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6E9479" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#6E9479" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="expenses" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#C2794A" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#C2794A" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatCompactCurrency(v, currency)}
        />
        <Tooltip
          formatter={(value: number, name) => [formatCurrency(value, currency), name === "income" ? "Income" : "Expenses"]}
          contentStyle={{ borderRadius: 8 }}
        />
        <Area type="monotone" dataKey="income" stroke="#3F6B4E" strokeWidth={2.5} fill="url(#income)" />
        <Area type="monotone" dataKey="expenses" stroke="#C2794A" strokeWidth={2.5} fill="url(#expenses)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
