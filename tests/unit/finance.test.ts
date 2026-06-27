import { describe, it, expect } from "vitest";
import {
  calculateHealthScore,
  savingsRate,
  cashFlow,
  budgetHealthScore,
  projectGoalCompletion,
  monthlySubscriptionCost,
  annualSubscriptionCost,
} from "@/lib/finance";

describe("savingsRate", () => {
  it("computes positive savings rate", () => {
    expect(savingsRate(5000, 3500)).toBeCloseTo(0.3);
  });
  it("returns 0 when income is zero", () => {
    expect(savingsRate(0, 100)).toBe(0);
  });
});

describe("cashFlow", () => {
  it("returns income minus expenses", () => {
    expect(cashFlow(5000, 3500)).toBe(1500);
  });
});

describe("calculateHealthScore", () => {
  it("returns a score between 0 and 100", () => {
    const result = calculateHealthScore({
      savingsRate: 0.25,
      debtRatio: 0.1,
      budgetAdherence: 0.9,
      emergencyFundMonths: 4,
    });
    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(100);
    expect(result.grade).toBeTruthy();
  });

  it("rates excellent for strong finances", () => {
    const result = calculateHealthScore({
      savingsRate: 0.3,
      debtRatio: 0,
      budgetAdherence: 1,
      emergencyFundMonths: 6,
    });
    expect(result.total).toBeGreaterThanOrEqual(80);
    expect(result.grade).toBe("Excellent");
  });
});

describe("budgetHealthScore", () => {
  it("returns 100 for empty budgets", () => {
    expect(budgetHealthScore([])).toBe(100);
  });
  it("penalizes over-budget categories", () => {
    const under = budgetHealthScore([{ monthlyLimit: 500, spent: 400 }]);
    const over = budgetHealthScore([{ monthlyLimit: 500, spent: 700 }]);
    expect(under).toBeGreaterThan(over);
  });
});

describe("projectGoalCompletion", () => {
  it("projects completion date", () => {
    const { monthsRemaining, projectedDate } = projectGoalCompletion(2000, 5000, 500);
    expect(monthsRemaining).toBe(6);
    expect(projectedDate).toBeInstanceOf(Date);
  });
  it("returns null when no contribution", () => {
    expect(projectGoalCompletion(1000, 5000, 0).monthsRemaining).toBeNull();
  });
});

describe("subscription costs", () => {
  it("normalizes monthly cost", () => {
    expect(monthlySubscriptionCost(120, 12)).toBe(10);
  });
  it("computes annual cost", () => {
    expect(annualSubscriptionCost(15, 1)).toBe(180);
  });
});
