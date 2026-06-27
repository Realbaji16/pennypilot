"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { askAssistant, generateInsights, type ChatMessage } from "@/ai/assistant";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/types";

export async function askAssistantAction(
  question: string,
  history: ChatMessage[] = [],
): Promise<ActionResult<{ answer: string }>> {
  const user = await requireUser();

  const limit = rateLimit(`assistant:${user.id}`, { limit: 20, windowMs: 60_000 });
  if (!limit.success) {
    return { success: false, message: "You're sending messages too fast. Please slow down." };
  }
  if (!question.trim()) return { success: false, message: "Ask me a question first." };

  const answer = await askAssistant(user.id, user.currency, question.slice(0, 500), history);
  return { success: true, data: { answer } };
}

export async function refreshInsightsAction(): Promise<ActionResult> {
  const user = await requireUser();
  const insights = await generateInsights(user.id, user.currency);

  // Replace existing auto-generated insights.
  await prisma.aIInsight.deleteMany({ where: { userId: user.id } });
  await prisma.aIInsight.createMany({
    data: insights.map((i) => ({
      userId: user.id,
      type: i.type as never,
      title: i.title,
      content: i.content,
    })),
  });

  revalidatePath("/dashboard");
  revalidatePath("/assistant");
  return { success: true, message: "Insights refreshed." };
}
