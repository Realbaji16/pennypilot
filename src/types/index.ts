export interface ActionResult<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export interface DashboardSummary {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number;
  cashFlow: number;
  budgetHealthScore: number;
  previousMonthIncome: number;
  previousMonthExpenses: number;
  netWorth: number;
}

export interface CategorySpend {
  categoryId: string | null;
  name: string;
  color: string;
  icon: string;
  amount: number;
  percent: number;
}

export interface MonthlyCashFlowPoint {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export interface SpendingTrendPoint {
  date: string;
  amount: number;
}
