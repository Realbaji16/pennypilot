import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { projectGoalCompletion } from "@/lib/finance";

export async function getGoals(userId: string) {
  const goals = await prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: [{ completedAt: "asc" }, { createdAt: "desc" }],
  });

  return goals.map((g) => {
    const target = toNumber(g.targetAmount);
    const current = toNumber(g.currentAmount);
    const percent = target > 0 ? Math.min(100, (current / target) * 100) : 0;

    // Estimate monthly contribution from time since creation.
    const monthsElapsed = Math.max(
      1,
      (Date.now() - g.createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30),
    );
    const avgMonthly = current / monthsElapsed;
    const projection = projectGoalCompletion(current, target, avgMonthly);

    return {
      ...g,
      targetAmount: target,
      currentAmount: current,
      percent,
      remaining: Math.max(0, target - current),
      isComplete: current >= target,
      projection,
    };
  });
}
