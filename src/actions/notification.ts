"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toNumber, startOfMonthUTC } from "@/lib/utils";
import { createNotification, markAllRead } from "@/services/notification-service";
import { sendNotificationEmail } from "@/lib/mail";
import type { ActionResult } from "@/types";

/** Creates a budget-exceeded notification when a category goes over budget. */
export async function checkBudgetAlert(
  userId: string,
  categoryId: string | null,
  date: Date,
): Promise<void> {
  if (!categoryId) return;
  const month = startOfMonthUTC(date);
  const budget = await prisma.budget.findUnique({
    where: { userId_categoryId_month: { userId, categoryId, month } },
    include: { category: true },
  });
  if (!budget) return;

  const spent = toNumber(budget.spent);
  let limit = toNumber(budget.monthlyLimit);

  // Rollover budgets get the prior month's unused amount added to the limit.
  if (budget.rollover) {
    const prevMonth = startOfMonthUTC(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)));
    const prev = await prisma.budget.findUnique({
      where: { userId_categoryId_month: { userId, categoryId, month: prevMonth } },
    });
    if (prev) limit += Math.max(0, toNumber(prev.monthlyLimit) - toNumber(prev.spent));
  }

  if (spent <= limit) return;

  // Avoid duplicate alerts within the same month.
  const recent = await prisma.notification.findFirst({
    where: {
      userId,
      type: "BUDGET_EXCEEDED",
      createdAt: { gte: month },
      message: { contains: budget.category.name },
    },
  });
  if (recent) return;

  const title = "Budget exceeded";
  const message = `You've exceeded your ${budget.category.name} budget — spent over the ${limit.toFixed(0)} limit.`;
  await createNotification(userId, "BUDGET_EXCEEDED", title, message, "/budgets");

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (user?.email) await sendNotificationEmail(user.email, title, message);
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const userId = await requireUserId();
  await markAllRead(userId);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function clearNotifications(): Promise<ActionResult> {
  const userId = await requireUserId();
  await prisma.notification.deleteMany({ where: { userId } });
  revalidatePath("/dashboard");
  return { success: true };
}

/**
 * Scans for upcoming bills / subscription renewals and creates notifications.
 * In production this would be triggered by a cron job (Vercel Cron).
 */
export async function runNotificationChecks(): Promise<ActionResult<{ created: number }>> {
  const userId = await requireUserId();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { success: false, message: "User not found." };

  const soon = new Date();
  soon.setDate(soon.getDate() + 3);

  const upcoming = await prisma.subscription.findMany({
    where: { userId, active: true, nextBillingDate: { lte: soon, gte: new Date() } },
  });

  let created = 0;
  for (const sub of upcoming) {
    const existing = await prisma.notification.findFirst({
      where: {
        userId,
        type: "SUBSCRIPTION_RENEWAL",
        message: { contains: sub.service },
        createdAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3) },
      },
    });
    if (existing) continue;
    await createNotification(
      userId,
      "SUBSCRIPTION_RENEWAL",
      "Upcoming renewal",
      `${sub.service} renews soon for ${toNumber(sub.amount).toFixed(2)}.`,
      "/subscriptions",
    );
    if (user.email) {
      await sendNotificationEmail(
        user.email,
        "Upcoming subscription renewal",
        `${sub.service} renews on ${sub.nextBillingDate.toDateString()}.`,
      );
    }
    created++;
  }

  revalidatePath("/dashboard");
  return { success: true, data: { created } };
}
