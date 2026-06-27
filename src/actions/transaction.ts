"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toNumber } from "@/lib/utils";
import { recomputeBudgetSpent } from "@/services/transaction-service";
import { getCategoryByName } from "@/services/category-service";
import { transactionSchema } from "@/validators/finance";
import { checkBudgetAlert } from "@/actions/notification";
import type { ActionResult } from "@/types";
import type { TransactionType } from "@prisma/client";

/**
 * Per-account balance effects of a transaction. Income credits its account,
 * expense debits it, and a transfer debits the source while crediting the
 * destination (net-zero across accounts but moving money between them).
 */
function balanceEffects(
  type: TransactionType,
  amount: number,
  accountId: string,
  transferAccountId: string | null,
): Record<string, number> {
  if (type === "INCOME") return { [accountId]: amount };
  if (type === "EXPENSE") return { [accountId]: -amount };
  if (type === "TRANSFER" && transferAccountId) {
    return { [accountId]: -amount, [transferAccountId]: amount };
  }
  return {};
}

/** Combines two effect maps (e.g. reversing the old then applying the new). */
function mergeEffects(...maps: Record<string, number>[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of maps) {
    for (const [id, delta] of Object.entries(m)) {
      out[id] = (out[id] ?? 0) + delta;
    }
  }
  return out;
}

/** Builds Prisma account-update ops from a net effects map, skipping no-ops. */
function effectsToOps(effects: Record<string, number>) {
  return Object.entries(effects)
    .filter(([, delta]) => delta !== 0)
    .map(([id, delta]) =>
      prisma.account.update({ where: { id }, data: { balance: { increment: delta } } }),
    );
}

export async function createTransaction(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const account = await prisma.account.findFirst({ where: { id: d.accountId, userId } });
  if (!account) return { success: false, message: "Account not found." };

  const isTransfer = d.type === "TRANSFER";
  const transferAccountId = isTransfer ? d.transferAccountId || null : null;
  if (isTransfer) {
    const dest = await prisma.account.findFirst({ where: { id: transferAccountId!, userId } });
    if (!dest) return { success: false, message: "Destination account not found." };
  }

  // Transfers move money, not category spend, so they carry no category.
  const categoryId = isTransfer ? null : d.categoryId || null;

  const effects = balanceEffects(d.type, d.amount, d.accountId, transferAccountId);

  await prisma.$transaction([
    prisma.transaction.create({
      data: {
        userId,
        accountId: d.accountId,
        transferAccountId,
        categoryId,
        amount: d.amount,
        description: d.description,
        type: d.type,
        merchant: d.merchant || null,
        notes: d.notes || null,
        date: d.date,
        recurring: d.recurring,
      },
    }),
    ...effectsToOps(effects),
  ]);

  await recomputeBudgetSpent(userId, categoryId, d.date);
  await checkBudgetAlert(userId, categoryId, d.date);

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  return { success: true, message: isTransfer ? "Transfer recorded." : "Transaction added." };
}

export async function updateTransaction(id: string, values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const existing = await prisma.transaction.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Transaction not found." };

  const account = await prisma.account.findFirst({ where: { id: d.accountId, userId } });
  if (!account) return { success: false, message: "Account not found." };

  const isTransfer = d.type === "TRANSFER";
  const transferAccountId = isTransfer ? d.transferAccountId || null : null;
  if (isTransfer) {
    const dest = await prisma.account.findFirst({ where: { id: transferAccountId!, userId } });
    if (!dest) return { success: false, message: "Destination account not found." };
  }

  const categoryId = isTransfer ? null : d.categoryId || null;

  // Net balance change = undo the old transaction's effects, then apply the new ones.
  const oldEffects = balanceEffects(
    existing.type,
    toNumber(existing.amount),
    existing.accountId,
    existing.transferAccountId,
  );
  const reversedOld = Object.fromEntries(
    Object.entries(oldEffects).map(([id, delta]) => [id, -delta]),
  );
  const newEffects = balanceEffects(d.type, d.amount, d.accountId, transferAccountId);
  const net = mergeEffects(reversedOld, newEffects);

  await prisma.$transaction([
    ...effectsToOps(net),
    prisma.transaction.update({
      where: { id },
      data: {
        accountId: d.accountId,
        transferAccountId,
        categoryId,
        amount: d.amount,
        description: d.description,
        type: d.type,
        merchant: d.merchant || null,
        notes: d.notes || null,
        date: d.date,
        recurring: d.recurring,
      },
    }),
  ]);

  await recomputeBudgetSpent(userId, existing.categoryId, existing.date);
  await recomputeBudgetSpent(userId, categoryId, d.date);
  await checkBudgetAlert(userId, categoryId, d.date);

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  return { success: true, message: isTransfer ? "Transfer updated." : "Transaction updated." };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.transaction.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Transaction not found." };

  const effects = balanceEffects(
    existing.type,
    toNumber(existing.amount),
    existing.accountId,
    existing.transferAccountId,
  );
  const reversed = Object.fromEntries(
    Object.entries(effects).map(([id, delta]) => [id, -delta]),
  );
  await prisma.$transaction([
    prisma.transaction.delete({ where: { id } }),
    ...effectsToOps(reversed),
  ]);

  await recomputeBudgetSpent(userId, existing.categoryId, existing.date);
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  return { success: true, message: "Transaction deleted." };
}

export async function categorizeTransaction(id: string, categoryId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.transaction.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Transaction not found." };
  await prisma.transaction.update({ where: { id }, data: { categoryId: categoryId || null } });
  await recomputeBudgetSpent(userId, categoryId || null, existing.date);
  revalidatePath("/transactions");
  return { success: true, message: "Category updated." };
}

interface CSVRow {
  date: string;
  description: string;
  amount: string;
  type?: string;
  merchant?: string;
  category?: string;
}

/** Bulk-imports transactions parsed from a CSV file. */
export async function bulkImportTransactions(
  accountId: string,
  rows: CSVRow[],
): Promise<ActionResult<{ imported: number }>> {
  const userId = await requireUserId();
  const account = await prisma.account.findFirst({ where: { id: accountId, userId } });
  if (!account) return { success: false, message: "Account not found." };

  let imported = 0;
  let netDelta = 0;

  for (const row of rows.slice(0, 1000)) {
    const amount = Math.abs(parseFloat(row.amount));
    if (!Number.isFinite(amount) || amount === 0) continue;
    const date = new Date(row.date);
    if (Number.isNaN(date.getTime())) continue;

    const rawType = (row.type ?? "").toUpperCase();
    const type: TransactionType =
      rawType === "INCOME" || parseFloat(row.amount) > 0 ? "INCOME" : "EXPENSE";

    let categoryId: string | null = null;
    if (row.category) {
      const cat = await getCategoryByName(userId, row.category);
      categoryId = cat?.id ?? null;
    }

    await prisma.transaction.create({
      data: {
        userId,
        accountId,
        categoryId,
        amount,
        description: row.description || "Imported transaction",
        type,
        merchant: row.merchant || null,
        date,
      },
    });
    netDelta += type === "INCOME" ? amount : -amount;
    imported++;
  }

  if (imported > 0) {
    await prisma.account.update({
      where: { id: accountId },
      data: { balance: { increment: netDelta } },
    });
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return { success: true, data: { imported }, message: `Imported ${imported} transactions.` };
}
