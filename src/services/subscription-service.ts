import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { BILLING_CYCLE_META } from "@/lib/constants";
import { annualSubscriptionCost, monthlySubscriptionCost } from "@/lib/finance";

export async function getSubscriptions(userId: string) {
  const subs = await prisma.subscription.findMany({
    where: { userId },
    orderBy: { nextBillingDate: "asc" },
  });

  return subs.map((s) => {
    const amount = toNumber(s.amount);
    const cycleMonths = BILLING_CYCLE_META[s.billingCycle].months;
    const daysUntil = Math.ceil(
      (s.nextBillingDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    return {
      ...s,
      amount,
      monthlyCost: monthlySubscriptionCost(amount, cycleMonths),
      annualCost: annualSubscriptionCost(amount, cycleMonths),
      daysUntil,
      dueSoon: daysUntil >= 0 && daysUntil <= 7,
    };
  });
}

export async function getSubscriptionSummary(userId: string) {
  const subs = await getSubscriptions(userId);
  const active = subs.filter((s) => s.active);
  return {
    subscriptions: subs,
    monthlyTotal: active.reduce((s, x) => s + x.monthlyCost, 0),
    annualTotal: active.reduce((s, x) => s + x.annualCost, 0),
    activeCount: active.length,
    upcoming: active.filter((s) => s.dueSoon),
  };
}

/**
 * Heuristically detects recurring payments from transaction history:
 * a merchant that appears 2+ times with a similar amount is likely a
 * subscription not yet tracked.
 */
export async function detectRecurringPayments(userId: string) {
  const txns = await prisma.transaction.findMany({
    where: { userId, type: "EXPENSE", merchant: { not: null } },
    select: { merchant: true, amount: true, date: true },
    orderBy: { date: "desc" },
    take: 500,
  });

  const byMerchant = new Map<string, { amount: number; date: Date }[]>();
  for (const t of txns) {
    const key = (t.merchant ?? "").toLowerCase();
    if (!key) continue;
    const arr = byMerchant.get(key) ?? [];
    arr.push({ amount: toNumber(t.amount), date: t.date });
    byMerchant.set(key, arr);
  }

  const tracked = new Set(
    (await prisma.subscription.findMany({ where: { userId }, select: { service: true } })).map(
      (s) => s.service.toLowerCase(),
    ),
  );

  const candidates: { merchant: string; amount: number; occurrences: number }[] = [];
  for (const [merchant, entries] of byMerchant) {
    if (entries.length < 2 || tracked.has(merchant)) continue;
    const amounts = entries.map((e) => e.amount);
    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const consistent = amounts.every((a) => Math.abs(a - avg) / avg < 0.15);
    if (consistent) {
      candidates.push({
        merchant: entries[0] ? merchant : merchant,
        amount: Math.round(avg * 100) / 100,
        occurrences: entries.length,
      });
    }
  }
  return candidates.sort((a, b) => b.occurrences - a.occurrences).slice(0, 8);
}
