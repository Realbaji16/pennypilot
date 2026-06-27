"use server";

import { requireUserId } from "@/lib/session";
import { detectRecurringPayments } from "@/services/subscription-service";
import type { ActionResult } from "@/types";

export async function detectRecurringAction(): Promise<
  ActionResult<{ merchant: string; amount: number; occurrences: number }[]>
> {
  const userId = await requireUserId();
  const candidates = await detectRecurringPayments(userId);
  return { success: true, data: candidates };
}
