import { prisma } from "@/lib/prisma";
import { toNumber, startOfMonthUTC, endOfMonthUTC, addMonthsUTC } from "@/lib/utils";
import type {
  CategorySpend,
  MonthlyCashFlowPoint,
  SpendingTrendPoint,
} from "@/types";

/** Spending grouped by category for a date range (defaults to current month). */
export async function getSpendingByCategory(
  userId: string,
  from?: Date,
  to?: Date,
): Promise<CategorySpend[]> {
  const start = from ?? startOfMonthUTC();
  const end = to ?? endOfMonthUTC();

  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { userId, type: "EXPENSE", date: { gte: start, lte: end } },
    _sum: { amount: true },
  });

  const categories = await prisma.category.findMany({ where: { userId } });
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const total = grouped.reduce((s, g) => s + toNumber(g._sum.amount), 0);

  return grouped
    .map((g) => {
      const cat = g.categoryId ? catMap.get(g.categoryId) : undefined;
      const amount = toNumber(g._sum.amount);
      return {
        categoryId: g.categoryId,
        name: cat?.name ?? "Uncategorized",
        color: cat?.color ?? "#94a3b8",
        icon: cat?.icon ?? "Wallet",
        amount,
        percent: total > 0 ? (amount / total) * 100 : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

/** Income vs expenses over the last N months. */
export async function getMonthlyCashFlow(
  userId: string,
  months = 6,
): Promise<MonthlyCashFlowPoint[]> {
  const now = new Date();
  const start = startOfMonthUTC(addMonthsUTC(now, -(months - 1)));

  const txns = await prisma.transaction.findMany({
    where: { userId, date: { gte: start }, type: { in: ["INCOME", "EXPENSE"] } },
    select: { amount: true, type: true, date: true },
  });

  const buckets = new Map<string, { income: number; expenses: number; date: Date }>();
  for (let i = 0; i < months; i++) {
    const d = startOfMonthUTC(addMonthsUTC(now, -(months - 1) + i));
    const key = d.toISOString().slice(0, 7);
    buckets.set(key, { income: 0, expenses: 0, date: d });
  }

  for (const t of txns) {
    const key = startOfMonthUTC(t.date).toISOString().slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const amt = toNumber(t.amount);
    if (t.type === "INCOME") bucket.income += amt;
    else bucket.expenses += amt;
  }

  return Array.from(buckets.values()).map((b) => ({
    month: b.date.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
    income: Math.round(b.income * 100) / 100,
    expenses: Math.round(b.expenses * 100) / 100,
    net: Math.round((b.income - b.expenses) * 100) / 100,
  }));
}

/** Daily expense trend for the current month. */
export async function getDailySpendingTrend(userId: string): Promise<SpendingTrendPoint[]> {
  const start = startOfMonthUTC();
  const end = endOfMonthUTC();
  const txns = await prisma.transaction.findMany({
    where: { userId, type: "EXPENSE", date: { gte: start, lte: end } },
    select: { amount: true, date: true },
    orderBy: { date: "asc" },
  });

  const byDay = new Map<string, number>();
  for (const t of txns) {
    const key = t.date.toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + toNumber(t.amount));
  }

  let cumulative = 0;
  return Array.from(byDay.entries()).map(([date, amount]) => {
    cumulative += amount;
    return { date: date.slice(8), amount: Math.round(cumulative * 100) / 100 };
  });
}

/** Net worth trajectory over the last N months (approximate, cumulative net flow). */
export async function getNetWorthTrend(userId: string, months = 6) {
  const cashFlow = await getMonthlyCashFlow(userId, months);
  const accounts = await prisma.account.findMany({
    where: { userId, archived: false },
    select: { balance: true, type: true },
  });
  const currentNetWorth = accounts.reduce((s, a) => {
    const bal = toNumber(a.balance);
    return s + (a.type === "CREDIT" ? -Math.abs(bal) : bal);
  }, 0);

  // Walk backwards from the current net worth using monthly net flow.
  const points: { month: string; value: number }[] = [];
  let running = currentNetWorth;
  for (let i = cashFlow.length - 1; i >= 0; i--) {
    points.unshift({ month: cashFlow[i].month, value: Math.round(running * 100) / 100 });
    running -= cashFlow[i].net;
  }
  return points;
}

/** Income trend over the last N months. */
export async function getIncomeTrend(userId: string, months = 6) {
  const cashFlow = await getMonthlyCashFlow(userId, months);
  return cashFlow.map((c) => ({ label: c.month, value: c.income }));
}
