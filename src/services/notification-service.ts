import type { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumber, startOfMonthUTC, addMonthsUTC, formatCurrency } from "@/lib/utils";
import { savingsRate as calcSavingsRate } from "@/lib/finance";
import { getMonthlyTotals } from "@/services/transaction-service";
import { sendNotificationEmail } from "@/lib/mail";

export async function getNotifications(userId: string, limit = 20) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadCount(userId: string) {
  return prisma.notification.count({ where: { userId, read: false } });
}

export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  link?: string,
) {
  return prisma.notification.create({
    data: { userId, type, title, message, link },
  });
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true },
  });
}

interface ScheduledResult {
  created: number;
  renewals: number;
  bills: number;
  budgets: number;
  goals: number;
  reports: number;
}

/**
 * Runs every notification check across all users. Intended to be invoked by a
 * scheduled cron job (e.g. daily). Each check is idempotent — it won't create
 * duplicate notifications for the same event.
 */
export async function runScheduledChecks(): Promise<ScheduledResult> {
  const result: ScheduledResult = { created: 0, renewals: 0, bills: 0, budgets: 0, goals: 0, reports: 0 };

  const renewals = await checkSubscriptionRenewals();
  const budgets = await checkBudgetsExceeded();
  const goals = await checkGoalsReached();
  const reports = await maybeGenerateMonthlyReports();

  result.renewals = renewals.renewals;
  result.bills = renewals.bills;
  result.budgets = budgets;
  result.goals = goals;
  result.reports = reports;
  result.created = renewals.renewals + renewals.bills + budgets + goals + reports;
  return result;
}

/** Notifies on subscriptions billing within 3 days, and "due tomorrow" bills. */
async function checkSubscriptionRenewals(): Promise<{ renewals: number; bills: number }> {
  const now = new Date();
  const soon = new Date();
  soon.setDate(soon.getDate() + 3);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const upcoming = await prisma.subscription.findMany({
    where: { active: true, nextBillingDate: { lte: soon, gte: now } },
    include: { user: { select: { id: true, email: true, currency: true } } },
  });

  let renewals = 0;
  let bills = 0;
  for (const sub of upcoming) {
    const dueTomorrow = sub.nextBillingDate <= tomorrow;
    const type: NotificationType = dueTomorrow ? "BILL_DUE" : "SUBSCRIPTION_RENEWAL";
    const amount = formatCurrency(toNumber(sub.amount), sub.user.currency);

    const existing = await prisma.notification.findFirst({
      where: {
        userId: sub.userId,
        type,
        message: { contains: sub.service },
        createdAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3) },
      },
    });
    if (existing) continue;

    const title = dueTomorrow ? "Bill due soon" : "Upcoming renewal";
    const message = dueTomorrow
      ? `${sub.service} (${amount}) is due on ${sub.nextBillingDate.toDateString()}.`
      : `${sub.service} renews on ${sub.nextBillingDate.toDateString()} for ${amount}.`;

    await createNotification(sub.userId, type, title, message, "/subscriptions");
    if (sub.user.email) await sendNotificationEmail(sub.user.email, title, message);
    if (dueTomorrow) bills++;
    else renewals++;
  }
  return { renewals, bills };
}

/** Notifies when a category's spending exceeds its (rollover-aware) budget. */
async function checkBudgetsExceeded(): Promise<number> {
  const month = startOfMonthUTC(new Date());
  const prevMonth = startOfMonthUTC(addMonthsUTC(month, -1));

  const [current, previous] = await Promise.all([
    prisma.budget.findMany({
      where: { month },
      include: { category: true, user: { select: { id: true, email: true, currency: true } } },
    }),
    prisma.budget.findMany({ where: { month: prevMonth } }),
  ]);

  const prevByKey = new Map(previous.map((b) => [`${b.userId}:${b.categoryId}`, b]));

  let created = 0;
  for (const b of current) {
    let limit = toNumber(b.monthlyLimit);
    if (b.rollover) {
      const prev = prevByKey.get(`${b.userId}:${b.categoryId}`);
      if (prev) limit += Math.max(0, toNumber(prev.monthlyLimit) - toNumber(prev.spent));
    }
    if (toNumber(b.spent) <= limit) continue;

    const existing = await prisma.notification.findFirst({
      where: {
        userId: b.userId,
        type: "BUDGET_EXCEEDED",
        createdAt: { gte: month },
        message: { contains: b.category.name },
      },
    });
    if (existing) continue;

    const title = "Budget exceeded";
    const message = `You've gone over your ${b.category.name} budget of ${formatCurrency(limit, b.user.currency)} this month.`;
    await createNotification(b.userId, "BUDGET_EXCEEDED", title, message, "/budgets");
    if (b.user.email) await sendNotificationEmail(b.user.email, title, message);
    created++;
  }
  return created;
}

/** Notifies when a savings goal reaches 100%. */
async function checkGoalsReached(): Promise<number> {
  const goals = await prisma.savingsGoal.findMany({
    where: { completedAt: null },
    include: { user: { select: { id: true, email: true } } },
  });

  let created = 0;
  for (const g of goals) {
    if (toNumber(g.currentAmount) < toNumber(g.targetAmount)) continue;

    await prisma.savingsGoal.update({ where: { id: g.id }, data: { completedAt: new Date() } });

    const title = "Goal reached";
    const message = `Congratulations — you reached your "${g.title}" goal!`;
    await createNotification(g.userId, "GOAL_REACHED", title, message, "/goals");
    if (g.user.email) await sendNotificationEmail(g.user.email, title, message);
    created++;
  }
  return created;
}

/**
 * On the first few days of a month, generates the prior month's report for each
 * user (persisting a FinancialReport) and sends a "report ready" notification.
 */
async function maybeGenerateMonthlyReports(): Promise<number> {
  const now = new Date();
  if (now.getUTCDate() > 3) return 0;

  const reportMonth = startOfMonthUTC(addMonthsUTC(startOfMonthUTC(now), -1));
  const users = await prisma.user.findMany({ select: { id: true, email: true, currency: true } });

  let created = 0;
  for (const user of users) {
    const existing = await prisma.notification.findFirst({
      where: { userId: user.id, type: "REPORT_READY", createdAt: { gte: startOfMonthUTC(now) } },
    });
    if (existing) continue;

    const { income, expenses } = await getMonthlyTotals(user.id, reportMonth);
    if (income === 0 && expenses === 0) continue;

    const savings = income - expenses;
    await prisma.financialReport.upsert({
      where: { userId_period_month: { userId: user.id, period: "MONTHLY", month: reportMonth } },
      create: { userId: user.id, period: "MONTHLY", month: reportMonth, income, expenses, savings },
      update: { income, expenses, savings },
    });

    const label = reportMonth.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    const title = "Monthly report ready";
    const message = `Your ${label} summary is ready: ${formatCurrency(income, user.currency)} in, ${formatCurrency(expenses, user.currency)} out, ${formatCurrency(savings, user.currency)} saved (${Math.round(calcSavingsRate(income, expenses) * 100)}% savings rate).`;
    await createNotification(user.id, "REPORT_READY", title, message, "/reports");
    if (user.email) await sendNotificationEmail(user.email, title, message);
    created++;
  }
  return created;
}
