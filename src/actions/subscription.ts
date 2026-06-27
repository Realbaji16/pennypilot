"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { subscriptionSchema } from "@/validators/finance";
import type { ActionResult } from "@/types";

export async function createSubscription(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = subscriptionSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  await prisma.subscription.create({
    data: {
      userId,
      service: parsed.data.service,
      amount: parsed.data.amount,
      billingCycle: parsed.data.billingCycle,
      nextBillingDate: parsed.data.nextBillingDate,
      categoryId: parsed.data.categoryId || null,
      icon: parsed.data.icon,
    },
  });
  revalidatePath("/subscriptions");
  revalidatePath("/dashboard");
  return { success: true, message: "Subscription added." };
}

export async function updateSubscription(id: string, values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = subscriptionSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const existing = await prisma.subscription.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Subscription not found." };

  await prisma.subscription.update({
    where: { id },
    data: {
      service: parsed.data.service,
      amount: parsed.data.amount,
      billingCycle: parsed.data.billingCycle,
      nextBillingDate: parsed.data.nextBillingDate,
      categoryId: parsed.data.categoryId || null,
      icon: parsed.data.icon,
    },
  });
  revalidatePath("/subscriptions");
  return { success: true, message: "Subscription updated." };
}

export async function toggleSubscription(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.subscription.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Subscription not found." };
  await prisma.subscription.update({ where: { id }, data: { active: !existing.active } });
  revalidatePath("/subscriptions");
  return { success: true, message: existing.active ? "Marked inactive." : "Marked active." };
}

export async function deleteSubscription(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const existing = await prisma.subscription.findFirst({ where: { id, userId } });
  if (!existing) return { success: false, message: "Subscription not found." };
  await prisma.subscription.delete({ where: { id } });
  revalidatePath("/subscriptions");
  return { success: true, message: "Subscription removed." };
}
