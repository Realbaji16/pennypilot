import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { GoalsManager } from "@/components/goals/goals-manager";
import { requireUser } from "@/lib/session";
import { getGoals } from "@/services/goal-service";

export const metadata: Metadata = { title: "Goals" };

export default async function GoalsPage() {
  const user = await requireUser();
  const goals = await getGoals(user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="Savings Goals" description="Set targets and watch your progress grow." />
      <GoalsManager
        goals={goals.map((g) => ({
          id: g.id,
          title: g.title,
          description: g.description,
          targetAmount: g.targetAmount,
          currentAmount: g.currentAmount,
          percent: g.percent,
          remaining: g.remaining,
          isComplete: g.isComplete,
          deadline: g.deadline,
          color: g.color,
          projection: g.projection,
        }))}
        currency={user.currency}
      />
    </div>
  );
}
