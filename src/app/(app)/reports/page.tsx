import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ReportActions } from "@/components/reports/report-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CashFlowChart } from "@/components/charts/cash-flow-chart";
import { TrendChart } from "@/components/charts/trend-chart";
import { requireUser } from "@/lib/session";
import { buildMonthlyReport } from "@/services/report-service";
import { formatCurrency, formatPercent } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  const user = await requireUser();
  const currency = user.currency;
  const report = await buildMonthlyReport(user.id);

  const csv = [
    `PennyPilot Report,${report.month}`,
    `Income,${report.income.toFixed(2)}`,
    `Expenses,${report.expenses.toFixed(2)}`,
    `Savings,${report.savings.toFixed(2)}`,
    `Savings Rate,${(report.savingsRate * 100).toFixed(1)}%`,
    "",
    "Category,Amount,Percent",
    ...report.categories.map((c) => `${c.name},${c.amount.toFixed(2)},${c.percent.toFixed(1)}%`),
  ].join("\n");

  return (
    <div className="space-y-6 print:space-y-4">
      <PageHeader title="Financial Report" description={report.month}>
        <ReportActions csv={csv} filename={`pennypilot-report-${report.month.replace(/\s/g, "-").toLowerCase()}.csv`} />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Income</p>
            <p className="mt-1 font-serif text-3xl font-medium text-success">{formatCurrency(report.income, currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Expenses</p>
            <p className="mt-1 font-serif text-3xl font-medium text-destructive">{formatCurrency(report.expenses, currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Savings</p>
            <p className="mt-1 font-serif text-3xl font-medium">{formatCurrency(report.savings, currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Savings rate</p>
            <p className="mt-1 font-serif text-3xl font-medium">{formatPercent(report.savingsRate * 100)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Income vs Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <CashFlowChart data={report.cashFlow} currency={currency} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Net Worth</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={report.netWorth} currency={currency} dataKey="value" xKey="month" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Spending Categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No spending recorded this month.</p>
            ) : (
              report.categories.map((c) => (
                <div key={c.categoryId ?? c.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </span>
                  <span className="font-medium">
                    {formatCurrency(c.amount, currency)} ({c.percent.toFixed(0)}%)
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Budget Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.budget.budgets.length === 0 ? (
              <p className="text-sm text-muted-foreground">No budgets set.</p>
            ) : (
              report.budget.budgets.map((b) => (
                <div key={b.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{b.category.name}</span>
                    {b.status === "over" ? (
                      <Badge variant="destructive">Over</Badge>
                    ) : (
                      <span className="text-muted-foreground">
                        {formatCurrency(b.spent, currency)} / {formatCurrency(b.monthlyLimit, currency)}
                      </span>
                    )}
                  </div>
                  <Progress
                    value={b.percent}
                    indicatorClassName={b.status === "over" ? "bg-destructive" : "bg-primary"}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
