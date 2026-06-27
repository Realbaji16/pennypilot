"use server";

import { requireUserId } from "@/lib/session";
import { getTransactions } from "@/services/transaction-service";
import { transactionsToCSV } from "@/services/report-service";
import type { ActionResult } from "@/types";

export async function exportTransactionsCSV(): Promise<ActionResult<{ csv: string; filename: string }>> {
  const userId = await requireUserId();
  const { items } = await getTransactions(userId, { limit: 100 });

  // Fetch all (paginate through) up to a sane cap.
  let all = items;
  let cursor = items.length === 100 ? items[items.length - 1]?.id : null;
  let guard = 0;
  while (cursor && guard < 50) {
    const next = await getTransactions(userId, { limit: 100, cursor });
    all = all.concat(next.items);
    cursor = next.nextCursor;
    guard++;
  }

  const csv = transactionsToCSV(all);
  const filename = `pennypilot-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
  return { success: true, data: { csv, filename } };
}
