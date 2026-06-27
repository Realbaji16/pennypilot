import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Activity, Target, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { InsightsPanel } from "@/components/dashboard/insights-panel";
import { HealthGrades } from "@/components/dashboard/health-grades";
import { CashFlowChart } from "@/components/charts/cash-flow-chart";
import { CategoryPie } from "@/components/charts/category-pie";
import { TransactionItem } from "@/components/transactions/transaction-item";
import { EmptyState } from "@/components/empty-state";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getDashboardSummary, getFinancialHealth } from "@/services/dashboard-service";
import { getRecentTransactions } from "@/services/transaction-service";
import { getMonthlyCashFlow, getSpendingByCategory } from "@/analytics";
import { getBudgetSummary } from "@/services/budget-service";
import { getGoals } from "@/services/goal-service";
import { getSubscriptionSummary } from "@/services/subscription-service";
import { formatCurrency, formatPercent } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

function pctChange(current: number, previous: number): number | undefined {
  if (previous === 0) return current === 0 ? 0 : undefined;
  return ((current - previous) / previous) * 100;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const currency = user.currency;

  const [summary, health, recent, cashFlow, categories, budget, goals, subs, insights] =
    await Promise.all([
      getDashboardSummary(user.id),
      getFinancialHealth(user.id),
      getRecentTransactions(user.id, 6),
      getMonthlyCashFlow(user.id, 6),
      getSpendingByCategory(user.id),
      getBudgetSummary(user.id),
      getGoals(user.id),
      getSubscriptionSummary(user.id),
      prisma.aIInsight.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 4 }),
    ]);

  const activeGoals = goals.filter((g) => !g.isComplete).slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight">
            Welcome back{user.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s your financial overview.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/assistant">Ask the AI coach</Link>
        </Button>
      </div>

      <HealthGrades health={health} />

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Balance"
          value={formatCurrency(summary.totalBalance, currency)}
          icon="Wallet"
          accent="#3F6B4E"
          index={0}
        />
        <StatCard
          title="Monthly Income"
          value={formatCurrency(summary.monthlyIncome, currency)}
          icon="TrendingUp"
          accent="#6E9479"
          change={pctChange(summary.monthlyIncome, summary.previousMonthIncome)}
          changeLabel="vs last month"
          index={1}
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(summary.monthlyExpenses, currency)}
          icon="TrendingDown"
          accent="#C2794A"
          change={pctChange(summary.monthlyExpenses, summary.previousMonthExpenses)}
          changeLabel="vs last month"
          invertChange
          index={2}
        />
        <StatCard
          title="Savings Rate"
          value={formatPercent(summary.savingsRate * 100)}
          icon="PiggyBank"
          accent="#6E9479"
          index={3}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cash flow */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-primary" /> Cash Flow
            </CardTitle>
            <Badge variant="outline">
              Net {formatCurrency(summary.cashFlow, currency)}
            </Badge>
          </CardHeader>
          <CardContent>
            <CashFlowChart data={cashFlow} currency={currency} />
          </CardContent>
        </Card>

        {/* AI Insights */}
        <InsightsPanel insights={insights} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent transactions */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Recent Transactions</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/transactions">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState
                icon="Receipt"
                title="No transactions yet"
                description="Add your first transaction to start tracking your money."
              />
            ) : (
              <div className="divide-y">
                {recent.map((t) => (
                  <TransactionItem
                    key={t.id}
                    description={t.description}
                    merchant={t.merchant}
                    amount={t.amount}
                    type={t.type}
                    date={t.date}
                    currency={currency}
                    category={t.category}
                    account={t.account}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Spending by category */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <EmptyState icon="PieChart" title="No spending data" description="This month's expenses will appear here." />
            ) : (
              <>
                <CategoryPie data={categories} currency={currency} />
                <div className="mt-4 space-y-2">
                  {categories.slice(0, 4).map((c) => (
                    <div key={c.categoryId ?? c.name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </span>
                      <span className="font-medium">{formatCurrency(c.amount, currency)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Budgets */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Budget Health</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/budgets">Manage</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {budget.budgets.length === 0 ? (
              <EmptyState icon="PieChart" title="No budgets set" />
            ) : (
              budget.budgets.slice(0, 4).map((b) => (
                <div key={b.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{b.category.name}</span>
                    <span className="text-muted-foreground">
                      {formatCurrency(b.spent, currency)} / {formatCurrency(b.monthlyLimit, currency)}
                    </span>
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

        {/* Goals */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-primary" /> Goals
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/goals">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeGoals.length === 0 ? (
              <EmptyState icon="Target" title="No active goals" />
            ) : (
              activeGoals.map((g) => (
                <div key={g.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{g.title}</span>
                    <span className="text-muted-foreground">{g.percent.toFixed(0)}%</span>
                  </div>
                  <Progress value={g.percent} indicatorClassName="bg-success" />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatCurrency(g.currentAmount, currency)} of {formatCurrency(g.targetAmount, currency)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming bills */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4 text-primary" /> Upcoming Bills
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/subscriptions">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {subs.upcoming.length === 0 ? (
              <EmptyState icon="CreditCard" title="No bills due soon" />
            ) : (
              subs.upcoming.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{s.service}</p>
                    <p className="text-xs text-muted-foreground">
                      in {s.daysUntil} day{s.daysUntil === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="font-semibold">{formatCurrency(s.amount, currency)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
