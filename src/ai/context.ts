import { formatCurrency } from "@/lib/utils";
import { getDashboardSummary, getFinancialHealth } from "@/services/dashboard-service";
import { getSpendingByCategory, getMonthlyCashFlow } from "@/analytics";
import { getBudgetSummary } from "@/services/budget-service";
import { getSubscriptionSummary } from "@/services/subscription-service";
import { addMonthsUTC, startOfMonthUTC, endOfMonthUTC } from "@/lib/utils";

export interface FinancialContext {
  currency: string;
  summary: Awaited<ReturnType<typeof getDashboardSummary>>;
  health: Awaited<ReturnType<typeof getFinancialHealth>>;
  topCategories: Awaited<ReturnType<typeof getSpendingByCategory>>;
  prevCategories: Awaited<ReturnType<typeof getSpendingByCategory>>;
  cashFlow: Awaited<ReturnType<typeof getMonthlyCashFlow>>;
  budgets: Awaited<ReturnType<typeof getBudgetSummary>>;
  subscriptions: Awaited<ReturnType<typeof getSubscriptionSummary>>;
}

/** Gathers a compact financial snapshot used to ground AI responses. */
export async function buildFinancialContext(
  userId: string,
  currency: string,
): Promise<FinancialContext> {
  const now = new Date();
  const prev = addMonthsUTC(now, -1);

  const [summary, health, topCategories, prevCategories, cashFlow, budgets, subscriptions] =
    await Promise.all([
      getDashboardSummary(userId),
      getFinancialHealth(userId),
      getSpendingByCategory(userId),
      getSpendingByCategory(userId, startOfMonthUTC(prev), endOfMonthUTC(prev)),
      getMonthlyCashFlow(userId, 6),
      getBudgetSummary(userId),
      getSubscriptionSummary(userId),
    ]);

  return { currency, summary, health, topCategories, prevCategories, cashFlow, budgets, subscriptions };
}

/** Serializes the context into a concise text block for the system prompt. */
export function contextToPrompt(ctx: FinancialContext): string {
  const c = ctx.currency;
  const fmt = (n: number) => formatCurrency(n, c);

  const topCats = ctx.topCategories
    .slice(0, 6)
    .map((cat) => `${cat.name}: ${fmt(cat.amount)} (${cat.percent.toFixed(0)}%)`)
    .join(", ");

  const prevMap = new Map(ctx.prevCategories.map((p) => [p.name, p.amount]));
  const changes = ctx.topCategories
    .slice(0, 6)
    .map((cat) => {
      const prev = prevMap.get(cat.name) ?? 0;
      if (prev === 0) return `${cat.name}: new this month`;
      const change = ((cat.amount - prev) / prev) * 100;
      return `${cat.name}: ${change >= 0 ? "+" : ""}${change.toFixed(0)}% vs last month`;
    })
    .join(", ");

  const overBudget = ctx.budgets.budgets
    .filter((b) => b.status === "over")
    .map((b) => `${b.category.name} (spent ${fmt(b.spent)} of ${fmt(b.monthlyLimit)})`)
    .join(", ");

  return [
    `Currency: ${c}`,
    `This month — income: ${fmt(ctx.summary.monthlyIncome)}, expenses: ${fmt(ctx.summary.monthlyExpenses)}, savings rate: ${(ctx.summary.savingsRate * 100).toFixed(0)}%, cash flow: ${fmt(ctx.summary.cashFlow)}.`,
    `Last month — income: ${fmt(ctx.summary.previousMonthIncome)}, expenses: ${fmt(ctx.summary.previousMonthExpenses)}.`,
    `Total balance / net worth: ${fmt(ctx.summary.totalBalance)}.`,
    `Financial health score: ${ctx.health.total}/100 (${ctx.health.grade}). Breakdown — savings rate ${ctx.health.savingsRate}, debt ratio ${ctx.health.debtRatio}, budget adherence ${ctx.health.budgetAdherence}, emergency fund ${ctx.health.emergencyFund}.`,
    `Top spending categories this month: ${topCats || "none"}.`,
    `Category changes: ${changes || "none"}.`,
    `Over-budget categories: ${overBudget || "none"}.`,
    `Subscriptions: ${ctx.subscriptions.activeCount} active, ${fmt(ctx.subscriptions.monthlyTotal)}/mo (${fmt(ctx.subscriptions.annualTotal)}/yr).`,
  ].join("\n");
}
