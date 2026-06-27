import { prisma } from "@/lib/prisma";
import { toNumber, startOfMonthUTC, addMonthsUTC } from "@/lib/utils";

export async function getBudgets(userId: string, date = new Date()) {
  const month = startOfMonthUTC(date);
  const budgets = await prisma.budget.findMany({
    where: { userId, month },
    include: { category: { select: { name: true, color: true, icon: true } } },
    orderBy: { createdAt: "asc" },
  });

  // For rollover budgets, carry the prior month's unused amount into this month.
  const prevMonth = addMonthsUTC(month, -1);
  let prevByCategory = new Map<string, { limit: number; spent: number }>();
  if (budgets.some((b) => b.rollover)) {
    const prev = await prisma.budget.findMany({ where: { userId, month: prevMonth } });
    prevByCategory = new Map(
      prev.map((p) => [p.categoryId, { limit: toNumber(p.monthlyLimit), spent: toNumber(p.spent) }]),
    );
  }

  return budgets.map((b) => {
    const baseLimit = toNumber(b.monthlyLimit);
    const spent = toNumber(b.spent);

    let rolloverAmount = 0;
    if (b.rollover) {
      const prev = prevByCategory.get(b.categoryId);
      if (prev) rolloverAmount = Math.max(0, prev.limit - prev.spent);
    }

    const limit = baseLimit + rolloverAmount;
    const remaining = limit - spent;
    const percent = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
    return {
      ...b,
      baseLimit,
      rolloverAmount,
      monthlyLimit: limit,
      spent,
      remaining,
      percent,
      status: spent > limit ? "over" : percent >= 85 ? "warning" : "ok",
    };
  });
}

export async function getBudgetSummary(userId: string, date = new Date()) {
  const budgets = await getBudgets(userId, date);
  const totalLimit = budgets.reduce((s, b) => s + b.monthlyLimit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  return {
    budgets,
    totalLimit,
    totalSpent,
    totalRemaining: totalLimit - totalSpent,
    overBudgetCount: budgets.filter((b) => b.status === "over").length,
  };
}
