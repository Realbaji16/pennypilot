import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";

/**
 * Creates a default "Cash" account for a brand-new user so the app is usable
 * immediately (transactions need at least one account). No-op if one exists.
 */
export async function seedStarterAccount(userId: string, currency = "USD") {
  const count = await prisma.account.count({ where: { userId } });
  if (count > 0) return;
  await prisma.account.create({
    data: { userId, name: "Cash", type: "CASH", balance: 0, currency },
  });
}

export async function getAccounts(userId: string) {
  const accounts = await prisma.account.findMany({
    where: { userId, archived: false },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { transactions: true } } },
  });
  return accounts.map((a) => ({
    ...a,
    balance: toNumber(a.balance),
    transactionCount: a._count.transactions,
  }));
}

export async function getTotalBalance(userId: string) {
  const accounts = await prisma.account.findMany({
    where: { userId, archived: false },
    select: { balance: true, type: true },
  });
  // Credit balances represent debt and count negatively toward net worth.
  return accounts.reduce((sum, a) => {
    const bal = toNumber(a.balance);
    return sum + (a.type === "CREDIT" ? -Math.abs(bal) : bal);
  }, 0);
}
