"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";
import type { CategorySpend } from "@/types";

export function CategoryPie({ data, currency }: { data: CategorySpend[]; currency: string }) {
  const chartData = data.slice(0, 8);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="amount"
          nameKey="name"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          stroke="none"
        >
          {chartData.map((entry) => (
            <Cell key={entry.categoryId ?? entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, _n, item) => [
            formatCurrency(value, currency),
            (item?.payload as CategorySpend)?.name,
          ]}
          contentStyle={{ borderRadius: 8 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
