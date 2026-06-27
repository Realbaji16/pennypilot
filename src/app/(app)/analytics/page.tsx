import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CashFlowChart } from "@/components/charts/cash-flow-chart";
import { CategoryPie } from "@/components/charts/category-pie";
import { TrendChart } from "@/components/charts/trend-chart";
import { EmptyState } from "@/components/empty-state";
import { requireUser } from "@/lib/session";
import {
  getSpendingByCategory,
  getMonthlyCashFlow,
  getNetWorthTrend,
  getIncomeTrend,
} from "@/analytics";
import { getBudgetSummary } from "@/services/budget-service";
import { getSubscriptionSummary } from "@/services/subscription-service";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await requireUser();
  const currency = user.currency;

  const [categories, cashFlow, netWorth, incomeTrend, budget, subs] = await Promise.all([
    getSpendingByCategory(user.id),
    getMonthlyCashFlow(user.id, 6),
    getNetWorthTrend(user.id, 6),
    getIncomeTrend(user.id, 6),
    getBudgetSummary(user.id),
    getSubscriptionSummary(user.id),
  ]);

  const expenseTrend = cashFlow.map((c) => ({ label: c.month, value: c.expenses }));
  const savingsTrend = cashFlow.map((c) => ({ label: c.month, value: Math.max(0, c.net) }));

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description="Deep insights into your financial behavior." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Monthly Cash Flow</CardTitle>
          </CardHeader>
          <CardContent>
            <CashFlowChart data={cashFlow} currency={currency} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <EmptyState icon="PieChart" title="No data" />
            ) : (
              <CategoryPie data={categories} currency={currency} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Net Worth Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={netWorth} currency={currency} dataKey="value" xKey="month" color="#3F6B4E" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Income Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={incomeTrend} currency={currency} type="bar" color="#6E9479" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Expense Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={expenseTrend} currency={currency} type="bar" color="#C2794A" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Savings Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={savingsTrend} currency={currency} color="#6E9479" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Budget Utilization</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {budget.budgets.length === 0 ? (
              <EmptyState icon="PieChart" title="No budgets set" />
            ) : (
              budget.budgets.map((b) => (
                <div key={b.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{b.category.name}</span>
                    <span className="text-muted-foreground">{b.percent.toFixed(0)}%</span>
                  </div>
                  <Progress
                    value={b.percent}
                    indicatorClassName={
                      b.status === "over" ? "bg-destructive" : b.status === "warning" ? "bg-warning" : "bg-primary"
                    }
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subscription Spending</CardTitle>
          </CardHeader>
          <CardContent>
            {subs.subscriptions.length === 0 ? (
              <EmptyState icon="CreditCard" title="No subscriptions" />
            ) : (
              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted-foreground">Total monthly</span>
                  <span className="text-xl font-bold">{formatCurrency(subs.monthlyTotal, currency)}</span>
                </div>
                {subs.subscriptions
                  .filter((s) => s.active)
                  .slice(0, 6)
                  .map((s) => {
                    const pct = subs.monthlyTotal > 0 ? (s.monthlyCost / subs.monthlyTotal) * 100 : 0;
                    return (
                      <div key={s.id}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span>{s.service}</span>
                          <span className="text-muted-foreground">{formatCurrency(s.monthlyCost, currency)}/mo</span>
                        </div>
                        <Progress value={pct} />
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
