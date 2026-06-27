"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { toNumber } from "@/lib/utils";
import { savingsGoalSchema, goalContributionSchema } from "@/validators/finance";
import { createNotification } from "@/services/notification-service";
import { sendNotificationEmail } from "@/lib/mail";
import type { ActionResult } from "@/types";

export async function createGoal(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = savingsGoalSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  await prisma.savingsGoal.create({
    data: {
      userId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      targetAmount: parsed.data.targetAmount,
      currentAmount: parsed.data.currentAmount,
      deadline: parsed.data.deadline ?? null,
      icon: parsed.data.icon,
      color: parsed.data.color,
    },
  });
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { success: true, message: "Goal created." };
}

export async function updateGoal(id: string, values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = savingsGoalSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const existing = await prisma.savingsGoal.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Goal not found." };

  await prisma.savingsGoal.update({
    where: { id },
    data: {
      title: parsed.data.title,
      description: parsed.data.description || null,
      targetAmount: parsed.data.targetAmount,
      currentAmount: parsed.data.currentAmount,
      deadline: parsed.data.deadline ?? null,
      icon: parsed.data.icon,
      color: parsed.data.color,
    },
  });
  revalidatePath("/goals");
  return { success: true, message: "Goal updated." };
}

export async function contributeToGoal(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = goalContributionSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const goal = await prisma.savingsGoal.findFirst({
    where: { id: parsed.data.goalId, userId },
  });
  if (!goal) return { success: false, message: "Goal not found." };

  const target = toNumber(goal.targetAmount);
  const newAmount = Math.max(0, toNumber(goal.currentAmount) + parsed.data.amount);
  const justCompleted = newAmount >= target && !goal.completedAt;

  await prisma.savingsGoal.update({
    where: { id: goal.id },
    data: {
      currentAmount: newAmount,
      completedAt: justCompleted ? new Date() : newAmount < target ? null : goal.completedAt,
    },
  });

  if (justCompleted) {
    const title = "Goal reached! 🎉";
    const message = `You hit your "${goal.title}" savings goal.`;
    await createNotification(userId, "GOAL_REACHED", title, message, "/goals");
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (user?.email) await sendNotificationEmail(user.email, title, message);
  }

  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { success: true, message: justCompleted ? "Goal reached! 🎉" : "Contribution added." };
}

export async function deleteGoal(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.savingsGoal.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Goal not found." };
  await prisma.savingsGoal.delete({ where: { id } });
  revalidatePath("/goals");
  return { success: true, message: "Goal deleted." };
}
