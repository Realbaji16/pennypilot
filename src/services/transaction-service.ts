import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumber, startOfMonthUTC, endOfMonthUTC } from "@/lib/utils";
import type { TransactionFilterInput } from "@/validators/finance";

export type SerializedTransaction = Awaited<
  ReturnType<typeof getTransactions>
>["items"][number];

export async function getTransactions(userId: string, filter: Partial<TransactionFilterInput> = {}) {
  const where: Prisma.TransactionWhereInput = { userId };

  if (filter.search) {
    where.OR = [
      { description: { contains: filter.search, mode: "insensitive" } },
      { merchant: { contains: filter.search, mode: "insensitive" } },
    ];
  }
  if (filter.type) where.type = filter.type;
  if (filter.categoryId) where.categoryId = filter.categoryId;
  if (filter.accountId) where.accountId = filter.accountId;
  if (filter.from || filter.to) {
    where.date = {};
    if (filter.from) where.date.gte = filter.from;
    if (filter.to) where.date.lte = filter.to;
  }

  const limit = filter.limit ?? 25;

  const items = await prisma.transaction.findMany({
    where,
    take: limit + 1, // fetch one extra to detect next page
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
    orderBy: [{ date: "desc" }, { id: "desc" }],
    include: {
      category: { select: { id: true, name: true, color: true, icon: true } },
      account: { select: { id: true, name: true, type: true } },
      transferAccount: { select: { id: true, name: true } },
    },
  });

  let nextCursor: string | null = null;
  if (items.length > limit) {
    const next = items.pop();
    nextCursor = next?.id ?? null;
  }

  return {
    items: items.map((t) => ({ ...t, amount: toNumber(t.amount) })),
    nextCursor,
  };
}

export async function getRecentTransactions(userId: string, limit = 6) {
  const items = await prisma.transaction.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: limit,
    include: {
      category: { select: { name: true, color: true, icon: true } },
      account: { select: { name: true } },
    },
  });
  return items.map((t) => ({ ...t, amount: toNumber(t.amount) }));
}

/** Aggregates income / expense totals for a given month. */
export async function getMonthlyTotals(userId: string, date = new Date()) {
  const start = startOfMonthUTC(date);
  const end = endOfMonthUTC(date);

  const grouped = await prisma.transaction.groupBy({
    by: ["type"],
    where: { userId, date: { gte: start, lte: end }, type: { in: ["INCOME", "EXPENSE"] } },
    _sum: { amount: true },
  });

  let income = 0;
  let expenses = 0;
  for (const g of grouped) {
    const sum = toNumber(g._sum.amount);
    if (g.type === "INCOME") income = sum;
    if (g.type === "EXPENSE") expenses = sum;
  }
  return { income, expenses };
}

/** Recomputes denormalized `spent` for any budgets affected by a category. */
export async function recomputeBudgetSpent(userId: string, categoryId: string | null, date: Date) {
  if (!categoryId) return;
  const month = startOfMonthUTC(date);
  const budget = await prisma.budget.findUnique({
    where: { userId_categoryId_month: { userId, categoryId, month } },
  });
  if (!budget) return;

  const end = endOfMonthUTC(date);
  const agg = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId,
      type: "EXPENSE",
      date: { gte: month, lte: end },
    },
    _sum: { amount: true },
  });
  await prisma.budget.update({
    where: { id: budget.id },
    data: { spent: toNumber(agg._sum.amount) },
  });
}
