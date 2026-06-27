import { getMonthlyTotals } from "@/services/transaction-service";
import { getSpendingByCategory, getMonthlyCashFlow, getNetWorthTrend } from "@/analytics";
import { getBudgetSummary } from "@/services/budget-service";
import { startOfMonthUTC, endOfMonthUTC, addMonthsUTC } from "@/lib/utils";

export interface MonthlyReport {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number;
  categories: Awaited<ReturnType<typeof getSpendingByCategory>>;
  cashFlow: Awaited<ReturnType<typeof getMonthlyCashFlow>>;
  netWorth: Awaited<ReturnType<typeof getNetWorthTrend>>;
  budget: Awaited<ReturnType<typeof getBudgetSummary>>;
}

export async function buildMonthlyReport(userId: string, date = new Date()): Promise<MonthlyReport> {
  const start = startOfMonthUTC(date);
  const end = endOfMonthUTC(date);

  const [{ income, expenses }, categories, cashFlow, netWorth, budget] = await Promise.all([
    getMonthlyTotals(userId, date),
    getSpendingByCategory(userId, start, end),
    getMonthlyCashFlow(userId, 6),
    getNetWorthTrend(userId, 6),
    getBudgetSummary(userId, date),
  ]);

  const savings = income - expenses;
  return {
    month: start.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    income,
    expenses,
    savings,
    savingsRate: income > 0 ? savings / income : 0,
    categories,
    cashFlow,
    netWorth,
    budget,
  };
}

/** Generates a CSV string for a list of transactions. */
export function transactionsToCSV(
  txns: {
    date: Date;
    description: string;
    merchant: string | null;
    type: string;
    amount: number;
    category?: { name: string } | null;
    account?: { name: string } | null;
  }[],
): string {
  const header = ["Date", "Description", "Merchant", "Category", "Account", "Type", "Amount"];
  const rows = txns.map((t) =>
    [
      t.date.toISOString().slice(0, 10),
      escapeCSV(t.description),
      escapeCSV(t.merchant ?? ""),
      escapeCSV(t.category?.name ?? ""),
      escapeCSV(t.account?.name ?? ""),
      t.type,
      t.amount.toFixed(2),
    ].join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

function escapeCSV(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export { addMonthsUTC };
