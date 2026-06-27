"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toNumber, startOfMonthUTC, endOfMonthUTC } from "@/lib/utils";
import { budgetSchema } from "@/validators/finance";
import type { ActionResult } from "@/types";

export async function upsertBudget(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = budgetSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const month = startOfMonthUTC(parsed.data.month ?? new Date());

  // Compute current spent for this category/month.
  const agg = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId: parsed.data.categoryId,
      type: "EXPENSE",
      date: { gte: month, lte: endOfMonthUTC(month) },
    },
    _sum: { amount: true },
  });

  await prisma.budget.upsert({
    where: {
      userId_categoryId_month: { userId, categoryId: parsed.data.categoryId, month },
    },
    create: {
      userId,
      categoryId: parsed.data.categoryId,
      monthlyLimit: parsed.data.monthlyLimit,
      rollover: parsed.data.rollover,
      month,
      spent: toNumber(agg._sum.amount),
    },
    update: {
      monthlyLimit: parsed.data.monthlyLimit,
      rollover: parsed.data.rollover,
      spent: toNumber(agg._sum.amount),
    },
  });

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return { success: true, message: "Budget saved." };
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.budget.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Budget not found." };
  await prisma.budget.delete({ where: { id } });
  revalidatePath("/budgets");
  return { success: true, message: "Budget removed." };
}

/**
 * Recommends a monthly budget for each spending category based on the
 * average of the last 3 months of actual spend (rounded up to a round number).
 */
export async function getBudgetRecommendations(): Promise<
  ActionResult<{ categoryId: string; name: string; recommended: number; avg: number }[]>
> {
  const userId = await requireUserId();
  const now = new Date();
  const from = startOfMonthUTC(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1)));

  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { userId, type: "EXPENSE", date: { gte: from } },
    _sum: { amount: true },
  });

  const categories = await prisma.category.findMany({ where: { userId } });
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const recs = grouped
    .filter((g) => g.categoryId)
    .map((g) => {
      const avg = toNumber(g._sum.amount) / 3;
      const recommended = Math.ceil((avg * 1.05) / 10) * 10; // +5% buffer, round to $10
      return {
        categoryId: g.categoryId as string,
        name: catMap.get(g.categoryId as string)?.name ?? "Uncategorized",
        recommended,
        avg: Math.round(avg * 100) / 100,
      };
    })
    .filter((r) => r.recommended > 0)
    .sort((a, b) => b.recommended - a.recommended);

  return { success: true, data: recs };
}
