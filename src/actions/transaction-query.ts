"use server";

import { requireUserId } from "@/lib/session";
import { getTransactions } from "@/services/transaction-service";
import { transactionFilterSchema } from "@/validators/finance";

export interface ClientTransaction {
  id: string;
  description: string;
  merchant: string | null;
  amount: number;
  type: string;
  date: string;
  accountId: string;
  transferAccountId: string | null;
  categoryId: string | null;
  notes: string | null;
  recurring: boolean;
  category: { id: string; name: string; color: string; icon: string } | null;
  account: { id: string; name: string; type: string } | null;
  transferAccount: { id: string; name: string } | null;
}

/** Paginated transaction query used for infinite scroll on the client. */
export async function loadTransactions(
  filter: Record<string, unknown>,
): Promise<{ items: ClientTransaction[]; nextCursor: string | null }> {
  const userId = await requireUserId();
  const parsed = transactionFilterSchema.partial().safeParse(filter);
  const safe = parsed.success ? parsed.data : {};

  const { items, nextCursor } = await getTransactions(userId, safe);
  return {
    items: items.map((t) => ({
      id: t.id,
      description: t.description,
      merchant: t.merchant,
      amount: t.amount,
      type: t.type,
      date: t.date.toISOString(),
      accountId: t.accountId,
      transferAccountId: t.transferAccountId,
      categoryId: t.categoryId,
      notes: t.notes,
      recurring: t.recurring,
      category: t.category,
      account: t.account,
      transferAccount: t.transferAccount,
    })),
    nextCursor,
  };
}
