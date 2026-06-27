import { prisma } from "@/lib/prisma";
import { addMonthsUTC, toNumber } from "@/lib/utils";
import { savingsRate as calcSavingsRate, cashFlow as calcCashFlow, calculateHealthScore } from "@/lib/finance";
import { getTotalBalance } from "@/services/account-service";
import { getMonthlyTotals } from "@/services/transaction-service";
import { getBudgetSummary } from "@/services/budget-service";
import { budgetHealthScore } from "@/lib/finance";
import type { DashboardSummary } from "@/types";

export async function getDashboardSummary(userId: string): Promise<DashboardSummary> {
  const now = new Date();
  const prevMonth = addMonthsUTC(now, -1);

  const [totalBalance, current, previous, budgetSummary] = await Promise.all([
    getTotalBalance(userId),
    getMonthlyTotals(userId, now),
    getMonthlyTotals(userId, prevMonth),
    getBudgetSummary(userId, now),
  ]);

  const rate = calcSavingsRate(current.income, current.expenses);

  return {
    totalBalance,
    monthlyIncome: current.income,
    monthlyExpenses: current.expenses,
    savingsRate: rate,
    cashFlow: calcCashFlow(current.income, current.expenses),
    budgetHealthScore: budgetHealthScore(
      budgetSummary.budgets.map((b) => ({ monthlyLimit: b.monthlyLimit, spent: b.spent })),
    ),
    previousMonthIncome: previous.income,
    previousMonthExpenses: previous.expenses,
    netWorth: totalBalance,
  };
}

/**
 * Computes the overall financial health score using savings rate, debt ratio,
 * budget adherence and emergency fund coverage.
 */
export async function getFinancialHealth(userId: string) {
  const now = new Date();
  const [{ income, expenses }, budgetSummary, accounts] = await Promise.all([
    getMonthlyTotals(userId, now),
    getBudgetSummary(userId, now),
    prisma.account.findMany({
      where: { userId, archived: false },
      select: { balance: true, type: true },
    }),
  ]);

  const assets = accounts
    .filter((a) => a.type !== "CREDIT")
    .reduce((s, a) => s + toNumber(a.balance), 0);
  const debt = accounts
    .filter((a) => a.type === "CREDIT")
    .reduce((s, a) => s + Math.abs(toNumber(a.balance)), 0);
  const liquidSavings = accounts
    .filter((a) => a.type === "SAVINGS" || a.type === "CHECKING" || a.type === "CASH")
    .reduce((s, a) => s + toNumber(a.balance), 0);

  const debtRatio = assets > 0 ? debt / assets : debt > 0 ? 1 : 0;
  const budgetAdherence =
    budgetSummary.totalLimit > 0
      ? Math.min(1, budgetSummary.totalLimit / Math.max(budgetSummary.totalSpent, 1))
      : 0.8;
  const emergencyFundMonths = expenses > 0 ? liquidSavings / expenses : liquidSavings > 0 ? 6 : 0;

  return calculateHealthScore({
    savingsRate: calcSavingsRate(income, expenses),
    debtRatio,
    budgetAdherence,
    emergencyFundMonths,
  });
}
