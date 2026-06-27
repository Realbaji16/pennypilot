import { clamp } from "@/lib/utils";

export interface HealthScoreInput {
  /** Monthly savings rate as a fraction (e.g. 0.3 = 30%). */
  savingsRate: number;
  /** Debt-to-asset ratio as a fraction (0 = no debt). */
  debtRatio: number;
  /** Budget adherence as a fraction (1 = perfectly within budget). */
  budgetAdherence: number;
  /** Emergency fund coverage in months of expenses. */
  emergencyFundMonths: number;
}

export interface HealthScoreBreakdown {
  total: number;
  savingsRate: number;
  debtRatio: number;
  budgetAdherence: number;
  emergencyFund: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs Work";
}

/**
 * Financial health scoring algorithm (0–100).
 *
 *   Savings Rate      → up to 30 pts
 *   Debt Ratio        → up to 20 pts
 *   Budget Adherence  → up to 18 pts  (rounds to a max of 100 with others)
 *   Emergency Fund    → up to 32 pts
 */
export function calculateHealthScore(input: HealthScoreInput): HealthScoreBreakdown {
  // Savings rate: 30% savings rate = full 30 points.
  const savingsRate = Math.round(clamp(input.savingsRate / 0.3, 0, 1) * 30);

  // Debt ratio: 0 debt = full 20 points, >= 0.5 ratio = 0 points.
  const debtRatio = Math.round(clamp(1 - input.debtRatio / 0.5, 0, 1) * 20);

  // Budget adherence: staying within budget = full 18 points.
  const budgetAdherence = Math.round(clamp(input.budgetAdherence, 0, 1) * 18);

  // Emergency fund: 6 months coverage = full 32 points.
  const emergencyFund = Math.round(clamp(input.emergencyFundMonths / 6, 0, 1) * 32);

  const total = clamp(savingsRate + debtRatio + budgetAdherence + emergencyFund, 0, 100);

  const grade =
    total >= 80 ? "Excellent" : total >= 65 ? "Good" : total >= 45 ? "Fair" : "Needs Work";

  return { total, savingsRate, debtRatio, budgetAdherence, emergencyFund, grade };
}

/** Converts a 0–100 sub-score into a letter grade (A, B+, C…). */
export function letterGrade(score0to100: number): string {
  const s = clamp(score0to100, 0, 100);
  if (s >= 93) return "A";
  if (s >= 85) return "A-";
  if (s >= 78) return "B+";
  if (s >= 70) return "B";
  if (s >= 62) return "B-";
  if (s >= 54) return "C+";
  if (s >= 46) return "C";
  if (s >= 38) return "C-";
  if (s >= 30) return "D";
  return "F";
}

/** savings rate = (income - expenses) / income */
export function savingsRate(income: number, expenses: number): number {
  if (income <= 0) return 0;
  return clamp((income - expenses) / income, -1, 1);
}

/** Cash flow = income - expenses. */
export function cashFlow(income: number, expenses: number): number {
  return income - expenses;
}

/**
 * Budget health score (0–100) across all category budgets.
 * Rewards staying under budget, penalises overspending.
 */
export function budgetHealthScore(
  budgets: { monthlyLimit: number; spent: number }[],
): number {
  if (budgets.length === 0) return 100;
  const scores = budgets.map((b) => {
    if (b.monthlyLimit <= 0) return 100;
    const ratio = b.spent / b.monthlyLimit;
    if (ratio <= 1) return 100 - ratio * 20; // within budget: 80–100
    return clamp(100 - (ratio - 1) * 100, 0, 80); // over budget: drops fast
  });
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/**
 * Linear projection of when a savings goal will complete given the
 * average monthly contribution.
 */
export function projectGoalCompletion(
  currentAmount: number,
  targetAmount: number,
  monthlyContribution: number,
): { monthsRemaining: number | null; projectedDate: Date | null } {
  const remaining = targetAmount - currentAmount;
  if (remaining <= 0) return { monthsRemaining: 0, projectedDate: new Date() };
  if (monthlyContribution <= 0) return { monthsRemaining: null, projectedDate: null };
  const monthsRemaining = Math.ceil(remaining / monthlyContribution);
  const projectedDate = new Date();
  projectedDate.setMonth(projectedDate.getMonth() + monthsRemaining);
  return { monthsRemaining, projectedDate };
}

/** Normalise a subscription's cost to a monthly figure. */
export function monthlySubscriptionCost(amount: number, cycleMonths: number): number {
  if (cycleMonths <= 0) return amount * 4; // weekly ≈ 4×/month
  return amount / cycleMonths;
}

export function annualSubscriptionCost(amount: number, cycleMonths: number): number {
  if (cycleMonths <= 0) return amount * 52; // weekly
  return (amount / cycleMonths) * 12;
}
