"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { accountSchema } from "@/validators/finance";
import type { ActionResult } from "@/types";

export async function createAccount(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = accountSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const account = await prisma.account.create({
    data: {
      userId,
      name: parsed.data.name,
      type: parsed.data.type,
      institution: parsed.data.institution || null,
      balance: parsed.data.balance,
      currency: parsed.data.currency,
    },
  });
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { success: true, data: { id: account.id }, message: "Account created." };
}

export async function updateAccount(id: string, values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = accountSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const existing = await prisma.account.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Account not found." };

  await prisma.account.update({
    where: { id },
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      institution: parsed.data.institution || null,
      balance: parsed.data.balance,
      currency: parsed.data.currency,
    },
  });
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { success: true, message: "Account updated." };
}

export async function deleteAccount(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.account.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Account not found." };
  await prisma.account.delete({ where: { id } });
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { success: true, message: "Account deleted." };
}
