import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { BudgetManager } from "@/components/budgets/budget-manager";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { getBudgetSummary } from "@/services/budget-service";
import { getCategories } from "@/services/category-service";
import { formatCurrency, getMonthLabel } from "@/lib/utils";

export const metadata: Metadata = { title: "Budgets" };

export default async function BudgetsPage() {
  const user = await requireUser();
  const [summary, categories] = await Promise.all([
    getBudgetSummary(user.id),
    getCategories(user.id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Budgets" description={`Category budgets for ${getMonthLabel(new Date())}`} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total budgeted</p>
            <p className="mt-1 font-serif text-3xl font-medium">{formatCurrency(summary.totalLimit, user.currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Spent</p>
            <p className="mt-1 font-serif text-3xl font-medium">{formatCurrency(summary.totalSpent, user.currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Remaining</p>
            <p className="mt-1 font-serif text-3xl font-medium text-success">
              {formatCurrency(summary.totalRemaining, user.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <BudgetManager
        budgets={summary.budgets.map((b) => ({
          id: b.id,
          categoryId: b.categoryId,
          monthlyLimit: b.monthlyLimit,
          baseLimit: b.baseLimit,
          rolloverAmount: b.rolloverAmount,
          spent: b.spent,
          remaining: b.remaining,
          percent: b.percent,
          status: b.status,
          rollover: b.rollover,
          category: b.category,
        }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        currency={user.currency}
      />
    </div>
  );
}
