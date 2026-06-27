"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { categorySchema } from "@/validators/finance";
import type { ActionResult } from "@/types";

export async function createCategory(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const existing = await prisma.category.findFirst({
    where: { userId, name: { equals: parsed.data.name, mode: "insensitive" } },
  });
  if (existing) return { success: false, message: "A category with this name already exists." };

  await prisma.category.create({ data: { userId, ...parsed.data } });
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  return { success: true, message: "Category created." };
}

export async function updateCategory(id: string, values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const existing = await prisma.category.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Category not found." };

  await prisma.category.update({ where: { id }, data: parsed.data });
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  return { success: true, message: "Category updated." };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.category.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Category not found." };
  if (existing.isDefault)
    return { success: false, message: "Default categories cannot be deleted." };
  await prisma.category.delete({ where: { id } });
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  return { success: true, message: "Category deleted." };
}
